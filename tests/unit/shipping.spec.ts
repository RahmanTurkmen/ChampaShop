import { describe, expect, it } from 'vitest'
import type { User } from '../../app/types/dummyjson'
import type { ShippingInfo } from '../../app/types/shipping'
import {
  EMPTY_SHIPPING,
  SHIPPING_LABELS,
  SHIPPING_MESSAGES as M,
  normalizePhone,
  prefillShipping,
  shippingErrorList,
  shippingFromUser,
  validateShipping,
} from '../../app/utils/shipping'

const valid: ShippingInfo = {
  name: 'Léa Dubois',
  address: '12 rue de la Paix',
  postalCode: '75002',
  city: 'Paris',
  phone: '06 12 34 56 78',
}

function errorsFor(input: unknown) {
  const result = validateShipping(input)
  if (result.success) throw new Error('validation inattendue')
  return result.errors
}

describe('validateShipping : succès', () => {
  it('accepte des coordonnées valides et normalise le téléphone', () => {
    expect(validateShipping(valid)).toEqual({
      success: true,
      data: { ...valid, phone: '0612345678' },
    })
  })

  it('retire les espaces en trop (début, fin, répétés)', () => {
    const result = validateShipping({
      name: '  Léa   Dubois ',
      address: ' 12   rue de la Paix  ',
      postalCode: ' 75002 ',
      city: '  Saint-Étienne ',
      phone: ' 06 12 34 56 78 ',
    })
    expect(result).toEqual({
      success: true,
      data: {
        name: 'Léa Dubois',
        address: '12 rue de la Paix',
        postalCode: '75002',
        city: 'Saint-Étienne',
        phone: '0612345678',
      },
    })
  })

  it('accepte les accents, tirets et apostrophes', () => {
    const result = validateShipping({
      ...valid,
      name: 'Zoë O’Connor-Lefèvre',
      city: "L'Haÿ-les-Roses",
    })
    expect(result.success).toBe(true)
  })

  it('ignore les champs en plus', () => {
    const result = validateShipping({ ...valid, email: 'lea@example.com' })
    expect(result).toEqual({ success: true, data: { ...valid, phone: '0612345678' } })
  })
})

describe('validateShipping : champs vides', () => {
  it('un message « obligatoire » par champ vide', () => {
    expect(errorsFor(EMPTY_SHIPPING)).toEqual({
      name: M.nameRequired,
      address: M.addressRequired,
      postalCode: M.postalCodeRequired,
      city: M.cityRequired,
      phone: M.phoneRequired,
    })
  })

  it('des espaces seuls comptent comme un champ vide', () => {
    expect(errorsFor({ ...valid, name: '   ', phone: ' . ' })).toEqual({
      name: M.nameRequired,
      phone: M.phoneRequired,
    })
  })

  it('entrée absente, non objet ou valeurs non textuelles : messages « obligatoire », sans exception', () => {
    for (const input of [undefined, null, 'texte', 42, [valid]]) {
      expect(Object.keys(errorsFor(input))).toHaveLength(5)
    }
    expect(errorsFor({ ...valid, postalCode: 75002, phone: null })).toEqual({
      postalCode: M.postalCodeRequired,
      phone: M.phoneRequired,
    })
  })
})

describe('validateShipping : code postal', () => {
  it.each(['7500', '750021', '75A02', 'ABCDE', '75-002', '7500２'])(
    'refuse « %s »',
    (postalCode) => {
      expect(errorsFor({ ...valid, postalCode })).toEqual({ postalCode: M.postalCodeInvalid })
    },
  )

  it.each([
    ['51 100', '51100'],
    [' 75 002 ', '75002'],
    ['75\u00a0002', '75002'],
  ])('accepte « %s » et retire les espaces : %s', (postalCode, normalized) => {
    const result = validateShipping({ ...valid, postalCode })
    expect(result).toEqual({
      success: true,
      data: { ...valid, phone: '0612345678', postalCode: normalized },
    })
  })

  it('accepte un code commençant par 0 (01000, 06000)', () => {
    expect(validateShipping({ ...valid, postalCode: '01000' }).success).toBe(true)
    expect(validateShipping({ ...valid, postalCode: '06000' }).success).toBe(true)
  })
})

describe('validateShipping : téléphone', () => {
  it.each([
    ['06 12 34 56 78', '0612345678'],
    ['06.12.34.56.78', '0612345678'],
    ['0612345678', '0612345678'],
    ['01 23.45 67 89', '0123456789'],
    ['+33 6 12 34 56 78', '0612345678'],
    ['0033 6 12 34 56 78', '0612345678'],
    ['00 33 6 12 34 56 78', '0612345678'],
  ])('accepte « %s » et le normalise en %s', (phone, normalized) => {
    const result = validateShipping({ ...valid, phone })
    expect(result).toEqual({ success: true, data: { ...valid, phone: normalized } })
  })

  it.each([
    '06 12 34 56 7',
    '06 12 34 56 789',
    '6 12 34 56 78',
    '00 12 34 56 78',
    '06-12-34-56-78',
    '06 12 34 56 7A',
    '+81 965-431-3024',
  ])('refuse « %s »', (phone) => {
    expect(errorsFor({ ...valid, phone })).toEqual({ phone: M.phoneInvalid })
  })

  it('normalizePhone retire espaces et points, et remplace +33 et 0033 par 0', () => {
    expect(normalizePhone(' 06 12.34 56 78 ')).toBe('0612345678')
    expect(normalizePhone('+33612345678')).toBe('0612345678')
    expect(normalizePhone('0033612345678')).toBe('0612345678')
  })
})

describe('validateShipping : nom, adresse et ville', () => {
  it('refuse les chiffres et symboles dans le nom et la ville', () => {
    expect(errorsFor({ ...valid, name: 'Léa 2', city: 'Paris!' })).toEqual({
      name: M.nameInvalid,
      city: M.cityInvalid,
    })
  })

  it('refuse un nom qui commence par un tiret ou une apostrophe', () => {
    expect(errorsFor({ ...valid, name: '-Léa' })).toEqual({ name: M.nameInvalid })
    expect(errorsFor({ ...valid, name: "'Léa" })).toEqual({ name: M.nameInvalid })
  })

  it('refuse une adresse trop courte', () => {
    expect(errorsFor({ ...valid, address: '12' })).toEqual({ address: M.addressTooShort })
  })

  it('refuse plus de 100 caractères, avec un seul message par champ', () => {
    const long = 'a'.repeat(101)
    expect(errorsFor({ ...valid, name: long, address: long, city: long })).toEqual({
      name: M.tooLong,
      address: M.tooLong,
      city: M.tooLong,
    })
  })

  it('accepte exactement 100 caractères', () => {
    expect(validateShipping({ ...valid, address: 'a'.repeat(100) }).success).toBe(true)
  })
})

describe('pré-remplissage depuis /auth/me', () => {
  const user: User = {
    id: 1,
    username: 'emilys',
    email: 'emily.johnson@x.dummyjson.com',
    firstName: 'Emily',
    lastName: 'Johnson',
    gender: 'female',
    image: '',
    phone: '+81 965-431-3024',
    address: { address: '626 Main Street', city: 'Phoenix', postalCode: '29112' },
  }

  it('shippingFromUser reprend nom, adresse, code postal, ville et téléphone', () => {
    expect(shippingFromUser(user)).toEqual({
      name: 'Emily Johnson',
      address: '626 Main Street',
      postalCode: '29112',
      city: 'Phoenix',
      phone: '+81 965-431-3024',
    })
  })

  it('profil incomplet : les champs absents restent vides', () => {
    const partial: User = { ...user, phone: undefined, address: undefined }
    expect(shippingFromUser(partial)).toEqual({
      ...EMPTY_SHIPPING,
      name: 'Emily Johnson',
    })
  })

  it('remplit uniquement les champs vides : la saisie n’est jamais écrasée', () => {
    const typed: ShippingInfo = { ...EMPTY_SHIPPING, name: 'Léa Dubois', city: '  ' }
    expect(prefillShipping(typed, user)).toEqual({
      name: 'Léa Dubois',
      address: '626 Main Street',
      postalCode: '29112',
      city: 'Phoenix',
      phone: '+81 965-431-3024',
    })
  })

  it('sans utilisateur, renvoie une copie inchangée', () => {
    const typed: ShippingInfo = { ...valid }
    const result = prefillShipping(typed, null)
    expect(result).toEqual(valid)
    expect(result).not.toBe(typed)
  })

  it('ne modifie pas l’objet reçu', () => {
    const typed = Object.freeze({ ...EMPTY_SHIPPING })
    prefillShipping(typed, user)
    expect(typed).toEqual(EMPTY_SHIPPING)
  })

  it('un téléphone étranger pré-rempli est proposé mais refusé à la validation', () => {
    const prefilled = prefillShipping(EMPTY_SHIPPING, user)
    expect(errorsFor(prefilled)).toEqual({ phone: M.phoneInvalid })
  })
})

describe('shippingErrorList', () => {
  it('suit l\'ordre des champs du formulaire, pas celui de l\'objet', () => {
    const list = shippingErrorList({ phone: M.phoneInvalid, name: M.nameRequired })
    expect(list).toEqual([
      { field: 'name', label: 'Nom complet', message: M.nameRequired },
      { field: 'phone', label: 'Téléphone', message: M.phoneInvalid },
    ])
  })

  it('renvoie une liste vide sans erreur', () => {
    expect(shippingErrorList({})).toEqual([])
  })

  it('donne un libellé à chaque champ du formulaire', () => {
    const all = shippingErrorList(errorsFor({}))
    expect(all.map((item) => item.field)).toEqual(['name', 'address', 'postalCode', 'city', 'phone'])
    expect(all.every((item) => item.label === SHIPPING_LABELS[item.field])).toBe(true)
  })
})
