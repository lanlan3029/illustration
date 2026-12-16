<template>
  <div class="catalog-state" role="status">
    <span>{{ message }}</span>
    <button v-if="retry" type="button" @click="$emit('retry')">
      {{ $i18n.locale === 'en' ? 'Retry' : '重试' }}
    </button>
  </div>
</template>

<script setup>
defineProps({ message: { type: String, required: true }, retry: Boolean })
defineEmits(['retry'])
</script>

<style scoped>
.catalog-state {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 16px;
  padding: 48px 16px;
  border: 1px dashed var(--ks-border);
  border-radius: var(--ks-radius-md);
  background: white;
  color: var(--ks-muted);
}
.catalog-state button {
  padding: 9px 20px;
  border: var(--ks-line);
  border-radius: var(--ks-radius-sm);
  background: var(--ks-primary);
  color: white;
  font-weight: bold;
  box-shadow: 2px 2px var(--ks-ink);
  cursor: pointer;
}
.catalog-state button:hover { background: var(--ks-primary-hover); }
</style>
