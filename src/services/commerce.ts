// Optional host integration. The default build never contacts a commerce or ad service.
export type Eligibility={purchasesAllowed:boolean;contextualAdsAllowed:boolean};
export type CatalogItem={sku:string;priceLabel:string};
export interface RageRunServices {
  eligibility():Promise<Eligibility>;
  catalog():Promise<CatalogItem[]>;
  entitlements():Promise<string[]>;
  // Return true only after the host has verified the transaction with its server.
  purchase(sku:string):Promise<boolean>;
  // The host must enforce consent, age eligibility, and contextual-only delivery.
  renderContextualAd(container:HTMLElement,placement:'world-map'):Promise<void>;
}
declare global {interface Window {RageRunServices?:RageRunServices;}}
export const PREMIUM_SKU='prism-runner';
export function services():RageRunServices|undefined {
  return typeof window==='undefined'?undefined:window.RageRunServices;
}
export function safeText(value:string) {
  return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
}
