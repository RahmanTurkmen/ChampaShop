<script setup lang="ts">
import type { ShippingErrors, ShippingField, ShippingInfo } from '~/types/shipping'
import { SHIPPING_LABELS, shippingErrorList, validateShipping } from '~/utils/shipping'

const props = defineProps<{
  /** Valeurs de départ : coordonnées déjà validées, ou pré-remplissage depuis le profil */
  initial: ShippingInfo
  /** id du <form> : le bouton « Continuer » de la page le soumet avec l'attribut `form` */
  formId: string
}>()

const emit = defineEmits<{
  /** Coordonnées valides et nettoyées par Zod */
  submit: [value: ShippingInfo]
}>()

const values = reactive<ShippingInfo>({ ...props.initial })
const errors = ref<ShippingErrors>({})
/** Après un premier envoi, les erreurs se mettent à jour pendant la saisie */
const submitted = ref<boolean>(false)

const errorList = computed(() => shippingErrorList(errors.value))
const summary = ref<HTMLElement | null>(null)

const uid = useId()
const inputId = (field: ShippingField): string => `${uid}-${field}`
const errorId = (field: ShippingField): string => `${uid}-${field}-error`
const phoneHintId = `${uid}-phone-hint`
const summaryTitleId = `${uid}-summary-title`

/** aria-describedby : l'aide éventuelle, puis le message d'erreur s'il y en a un */
function describedBy(field: ShippingField, hintId?: string): string | undefined {
  const ids = [hintId, errors.value[field] ? errorId(field) : undefined].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

watch(values, () => {
  if (!submitted.value) return
  const result = validateShipping(values)
  errors.value = result.success ? {} : result.errors
})

async function onSubmit(): Promise<void> {
  submitted.value = true
  const result = validateShipping(values)
  if (result.success) {
    errors.value = {}
    emit('submit', result.data)
    return
  }
  errors.value = result.errors
  // Le récapitulatif reçoit le focus : le lecteur d'écran lit son titre et la liste des erreurs
  await nextTick()
  summary.value?.focus()
}

/** Lien du récapitulatif : on place le focus dans le champ sans modifier l'URL (#ancre) */
function focusField(field: ShippingField): void {
  document.getElementById(inputId(field))?.focus()
}
</script>

<template>
  <form :id="formId" class="shipping" novalidate @submit.prevent="onSubmit">
    <div
      v-if="errorList.length > 0"
      ref="summary"
      class="alert alert--error shipping__summary"
      tabindex="-1"
      :aria-labelledby="summaryTitleId"
    >
      <h2 :id="summaryTitleId" class="shipping__summary-title">
        {{
          errorList.length === 1
            ? '1 champ est à corriger'
            : `${errorList.length} champs sont à corriger`
        }}
      </h2>
      <ul>
        <li v-for="item in errorList" :key="item.field">
          <a :href="`#${inputId(item.field)}`" @click.prevent="focusField(item.field)">
            {{ item.label }} : {{ item.message }}
          </a>
        </li>
      </ul>
    </div>

    <p class="muted">Tous les champs sont obligatoires.</p>

    <div class="field">
      <label :for="inputId('name')">{{ SHIPPING_LABELS.name }} (obligatoire)</label>
      <input
        :id="inputId('name')"
        v-model="values.name"
        class="input"
        type="text"
        name="name"
        autocomplete="name"
        required
        :aria-invalid="errors.name ? 'true' : undefined"
        :aria-describedby="describedBy('name')"
      >
      <p v-if="errors.name" :id="errorId('name')" class="shipping__error">{{ errors.name }}</p>
    </div>

    <div class="field">
      <label :for="inputId('address')">{{ SHIPPING_LABELS.address }} (obligatoire)</label>
      <input
        :id="inputId('address')"
        v-model="values.address"
        class="input"
        type="text"
        name="address"
        autocomplete="street-address"
        required
        :aria-invalid="errors.address ? 'true' : undefined"
        :aria-describedby="describedBy('address')"
      >
      <p v-if="errors.address" :id="errorId('address')" class="shipping__error">
        {{ errors.address }}
      </p>
    </div>

    <div class="shipping__row">
      <div class="field">
        <label :for="inputId('postalCode')">{{ SHIPPING_LABELS.postalCode }} (obligatoire)</label>
        <input
          :id="inputId('postalCode')"
          v-model="values.postalCode"
          class="input"
          type="text"
          name="postalCode"
          inputmode="numeric"
          autocomplete="postal-code"
          maxlength="5"
          required
          :aria-invalid="errors.postalCode ? 'true' : undefined"
          :aria-describedby="describedBy('postalCode')"
        >
        <p v-if="errors.postalCode" :id="errorId('postalCode')" class="shipping__error">
          {{ errors.postalCode }}
        </p>
      </div>

      <div class="field">
        <label :for="inputId('city')">{{ SHIPPING_LABELS.city }} (obligatoire)</label>
        <input
          :id="inputId('city')"
          v-model="values.city"
          class="input"
          type="text"
          name="city"
          autocomplete="address-level2"
          required
          :aria-invalid="errors.city ? 'true' : undefined"
          :aria-describedby="describedBy('city')"
        >
        <p v-if="errors.city" :id="errorId('city')" class="shipping__error">{{ errors.city }}</p>
      </div>
    </div>

    <div class="field">
      <label :for="inputId('phone')">{{ SHIPPING_LABELS.phone }} (obligatoire)</label>
      <p :id="phoneHintId" class="muted shipping__hint">Exemple : 06 12 34 56 78</p>
      <input
        :id="inputId('phone')"
        v-model="values.phone"
        class="input"
        type="tel"
        name="phone"
        autocomplete="tel"
        required
        :aria-invalid="errors.phone ? 'true' : undefined"
        :aria-describedby="describedBy('phone', phoneHintId)"
      >
      <p v-if="errors.phone" :id="errorId('phone')" class="shipping__error">{{ errors.phone }}</p>
    </div>
  </form>
</template>

<style scoped>
.shipping {
  display: grid;
  gap: 16px;
  max-width: 640px;
}

.shipping__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 16px;
}

.shipping__summary-title {
  margin: 0 0 8px;
  font-size: 1.1rem;
}

.shipping__summary ul {
  margin: 0;
  padding-left: 20px;
}

.shipping__summary a {
  color: inherit;
}

.shipping__hint {
  margin: 0;
  font-size: 0.85rem;
}

.shipping__error {
  margin: 0;
  color: var(--color-danger);
  font-size: 0.9rem;
}

.input[aria-invalid='true'] {
  border-color: var(--color-danger);
  border-width: 2px;
}

@media (max-width: 600px) {
  .shipping__row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
