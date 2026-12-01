// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  vite: {
    css: {
      preprocessorOptions: {
        less: {
          additionalData: '@import "~/assets/less/vars.less";'
        }
      }
    }
  },

  app: {
    head: {
      title: 'E I D E N___B L O C K',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Eiden Block — Live multi-chain EVM blockchain explorer.' }
      ]
    }
  },

  devtools: {
    enabled: false
  },

  runtimeConfig: {
    DATA_PROVIDER: process.env.DATA_PROVIDER || 'rpc',
    ACCESS_TOKEN: process.env.ACCESS_TOKEN || '',
    API_BASE_URL: process.env.API_BASE_URL || 'https://graphql.bitquery.io',
    API_STREAMING_URL: process.env.API_STREAMING_URL || 'https://streaming.bitquery.io/graphql',
    BITQUERY_DATASET: process.env.BITQUERY_DATASET || 'realtime',
    MOCK_MODE: process.env.MOCK_MODE || 'false',
    RPC_URL_ETH: process.env.RPC_URL_ETH || '',
    RPC_URL_BASE: process.env.RPC_URL_BASE || '',
    RPC_URL_ARBITRUM: process.env.RPC_URL_ARBITRUM || '',
    RPC_URL_POLYGON: process.env.RPC_URL_POLYGON || '',
    RPC_URL_BSC: process.env.RPC_URL_BSC || '',

    public: {
      DEFAULT_NETWORK: 'eth'
    }
  },

  modules: [
    '@nuxt/eslint',
    '@nuxt/test-utils/module',
    '@pinia/nuxt'
  ],

  compatibilityDate: '2025-07-15'
});
