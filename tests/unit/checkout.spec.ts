import { describe, expect, it } from 'vitest'
import {
  CHECKOUT_STEPS,
  highestAllowedStep,
  nextStep,
  parseStep,
  previousStep,
  resolveStep,
  stepLabel,
  stepStatus,
  stepTitle,
  type CheckoutProgress,
} from '../../app/utils/checkout'

const full: CheckoutProgress = {
  hasItems: true,
  isLoggedIn: true,
  hasCustomer: true,
  hasDelivery: true,
  hasOrder: false,
}

describe('parseStep', () => {
  it('accepte les chiffres de 1 à 5, en texte ou dans un tableau', () => {
    expect(parseStep('3')).toBe(3)
    expect(parseStep(['2', '4'])).toBe(2)
    expect(parseStep(' 5 ')).toBe(5)
  })

  it('refuse tout le reste', () => {
    for (const v of [undefined, null, '', '0', '6', '-1', '2.5', 'abc', '12', 3, []]) {
      expect(parseStep(v)).toBeNull()
    }
  })
})

describe('highestAllowedStep', () => {
  it('panier vide : étape 1', () => {
    expect(highestAllowedStep({ ...full, hasItems: false })).toBe(1)
  })

  it('invité avec un panier : étape 2 (connexion)', () => {
    expect(highestAllowedStep({ ...full, isLoggedIn: false })).toBe(2)
  })

  it('connecté sans coordonnées : étape 3', () => {
    expect(highestAllowedStep({ ...full, hasCustomer: false, hasDelivery: false })).toBe(3)
  })

  it('coordonnées saisies, pas de livraison : étape 4', () => {
    expect(highestAllowedStep({ ...full, hasDelivery: false })).toBe(4)
  })

  it('tout est renseigné : étape 5', () => {
    expect(highestAllowedStep(full)).toBe(5)
  })
})

describe('commande confirmée (hasOrder)', () => {
  const ordered: CheckoutProgress = { ...full, hasItems: false, hasOrder: true }

  it('seule la confirmation est affichable, même avec un panier vide', () => {
    expect(highestAllowedStep(ordered)).toBe(5)
  })

  it('le retour navigateur (étape 4, 1, ou rien) ramène à la confirmation', () => {
    expect(resolveStep('4', ordered)).toBe(5)
    expect(resolveStep('1', ordered)).toBe(5)
    expect(resolveStep(undefined, ordered)).toBe(5)
  })
})

describe('resolveStep', () => {
  it("garde l'étape demandée si elle est autorisée", () => {
    expect(resolveStep('3', full)).toBe(3)
    expect(resolveStep('1', full)).toBe(1)
  })

  it("ramène à l'étape la plus avancée possible quand on recharge sans données", () => {
    expect(resolveStep('5', { ...full, hasCustomer: false, hasDelivery: false })).toBe(3)
    expect(resolveStep('4', { ...full, hasItems: false })).toBe(1)
  })

  it("une valeur invalide ou absente donne l'étape 1", () => {
    expect(resolveStep(undefined, full)).toBe(1)
    expect(resolveStep('99', full)).toBe(1)
  })
})

describe('nextStep / previousStep', () => {
  it("avance et recule d'une étape", () => {
    expect(nextStep(1)).toBe(2)
    expect(previousStep(4)).toBe(3)
  })

  it('reste dans les bornes', () => {
    expect(nextStep(5)).toBe(5)
    expect(previousStep(1)).toBe(1)
  })
})

describe('stepTitle / stepLabel', () => {
  it('construit le titre annoncé à chaque étape', () => {
    expect(stepTitle(3)).toBe('Étape 3 sur 5 : Coordonnées · ChampaShop')
    expect(stepTitle(1, 'Boutique')).toBe('Étape 1 sur 5 : Panier · Boutique')
  })

  it('a un libellé pour chacune des 5 étapes', () => {
    expect(CHECKOUT_STEPS).toHaveLength(5)
    expect(stepLabel(4)).toBe('Livraison et paiement')
  })
})

describe('stepStatus', () => {
  it('distingue terminée, courante et à venir', () => {
    expect(stepStatus(1, 3)).toBe('done')
    expect(stepStatus(3, 3)).toBe('current')
    expect(stepStatus(4, 3)).toBe('upcoming')
  })
})
