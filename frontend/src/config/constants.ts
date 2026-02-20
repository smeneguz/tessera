export const NETWORK = (import.meta.env.VITE_NETWORK || 'testnet') as 'testnet' | 'mainnet';
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID || '0x277ad2c74499fbc0d10dfcb1c693d32a776fefda6b781aafb115713c7a3ef2dd';
export const TRADE_REGISTRY_ID = import.meta.env.VITE_TRADE_REGISTRY_ID || '0x34cdfec787cf7a21cae9387bd3dbc4289584673a846724a17fb90c653de6279b';
export const SCORE_REGISTRY_ID = import.meta.env.VITE_SCORE_REGISTRY_ID || '0x780ac1c6d2b13edcdbdda7471b3bcdc4f5ce176f3bff171fb7a1b715234698dd';
export const CLOCK_ID = '0x6';
export const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://api.testnet.iota.cafe:443';
export const EXPLORER_URL = 'https://explorer.iota.org';
