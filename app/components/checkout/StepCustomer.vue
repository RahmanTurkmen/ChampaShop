<script setup lang="ts">
import type { ShippingInfo } from '~/types/shipping'
import { useAuthStore } from '~/stores/auth'
import { useCheckoutStore } from '~/stores/checkout'
import { EMPTY_SHIPPING, prefillShipping } from '~/utils/shipping'

defineProps<{ formId: string }>()
const emit = defineEmits<{ done: [] }>()

const auth = useAuthStore()
const checkout = useCheckoutStore()

// Coordonnées déjà validées (retour à cette étape), sinon pré-remplissage depuis /auth/me
const initial = computed<ShippingInfo>(
  () => checkout.customer ?? prefillShipping({ ...EMPTY_SHIPPING }, auth.user),
)

function onSubmit(value: ShippingInfo): void {
  // En mémoire seulement (store Pinia) : ni cookie ni localStorage pour l'adresse et le téléphone
  checkout.setCustomer(value)
  emit('done')
}
</script>

<template>
  <section aria-label="Coordonnées de livraison">
    <CheckoutShippingForm :form-id="formId" :initial="initial" @submit="onSubmit" />
  </section>
</template>
