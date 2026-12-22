import { createContext, useContext } from 'react';

/** CSP nonce for inline scripts. Set on the server only; browsers hide it after parsing. */
export const NonceContext = createContext('');
export const useNonce = () => useContext(NonceContext);
