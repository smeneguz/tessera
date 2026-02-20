import React from 'react';
import ReactDOM from 'react-dom/client';
import '@iota/dapp-kit/dist/index.css';
import './index.css';
import { IotaClientProvider, WalletProvider } from '@iota/dapp-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NETWORK, RPC_URL } from './config/constants';
import App from './App';

const queryClient = new QueryClient();
const networks = {
  [NETWORK]: { url: RPC_URL },
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <IotaClientProvider networks={networks} defaultNetwork={NETWORK}>
        <WalletProvider autoConnect>
          <App />
        </WalletProvider>
      </IotaClientProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
