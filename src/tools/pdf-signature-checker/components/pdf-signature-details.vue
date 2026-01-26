<script setup lang="ts">
import type { SignatureInfo } from '../pdf-signature-checker.types';
import { translate as t } from '@/plugins/i18n.plugin';

const props = defineProps<{ signature: SignatureInfo }>();
const { signature } = toRefs(props);

const tableHeaders = {
  validityPeriod: t('tools.pdf-signature-checker.validityPeriodLabel'),
  issuedBy: t('tools.pdf-signature-checker.issuedByLabel'),
  issuedTo: t('tools.pdf-signature-checker.issuedToLabel'),
  pemCertificate: t('tools.pdf-signature-checker.pemCertificateLabel'),
};

const certs = computed(() => signature.value.meta.certs.map((certificate, index) => ({
  ...certificate,
  validityPeriod: {
    notBefore: new Date(certificate.validityPeriod.notBefore).toLocaleString(),
    notAfter: new Date(certificate.validityPeriod.notAfter).toLocaleString(),
  },
  certificateName: t('tools.pdf-signature-checker.signatureCertificatesLabel').replace('{index}', (index + 1).toString()),
})),
);
</script>

<template>
  <div flex flex-col gap-2>
    <c-table :data="certs" :headers="tableHeaders">
      <template #validityPeriod="{ value }">
        <c-key-value-list
          :items="[{
            label: t('tools.pdf-signature-checker.notBeforeLabel'),
            value: value.notBefore,
          }, {
            label: t('tools.pdf-signature-checker.notAfterLabel'),
            value: value.notAfter,
          }]"
        />
      </template>

      <template #issuedBy="{ value }">
        <c-key-value-list
          :items="[{
            label: t('tools.pdf-signature-checker.commonNameLabel'),
            value: value.commonName,
          }, {
            label: t('tools.pdf-signature-checker.organizationNameLabel'),
            value: value.organizationName,
          }, {
            label: t('tools.pdf-signature-checker.countryNameLabel'),
            value: value.countryName,
          }, {
            label: t('tools.pdf-signature-checker.localityNameLabel'),
            value: value.localityName,
          }, {
            label: t('tools.pdf-signature-checker.organizationalUnitNameLabel'),
            value: value.organizationalUnitName,
          }, {
            label: t('tools.pdf-signature-checker.stateOrProvinceNameLabel'),
            value: value.stateOrProvinceName,
          }]"
        />
      </template>

      <template #issuedTo="{ value }">
        <c-key-value-list
          :items="[{
            label: t('tools.pdf-signature-checker.commonNameLabel'),
            value: value.commonName,
          }, {
            label: t('tools.pdf-signature-checker.organizationNameLabel'),
            value: value.organizationName,
          }, {
            label: t('tools.pdf-signature-checker.countryNameLabel'),
            value: value.countryName,
          }, {
            label: t('tools.pdf-signature-checker.localityNameLabel'),
            value: value.localityName,
          }, {
            label: t('tools.pdf-signature-checker.organizationalUnitNameLabel'),
            value: value.organizationalUnitName,
          }, {
            label: t('tools.pdf-signature-checker.stateOrProvinceNameLabel'),
            value: value.stateOrProvinceName,
          }]"
        />
      </template>

      <template #pemCertificate="{ value }">
        <c-modal-value :value="value" :label="t('tools.pdf-signature-checker.viewPemCertLabel')">
          <template #value>
            <div break-all text-xs>
              {{ value }}
            </div>
          </template>
        </c-modal-value>
      </template>
    </c-table>
  </div>
</template>
