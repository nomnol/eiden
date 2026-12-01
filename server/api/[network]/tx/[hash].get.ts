import { defineEventHandler, getRouterParam } from 'h3';
import { fetchTransactionDetail } from '../../../utils/explorerService';

export default defineEventHandler(async (event) => {
  const network = getRouterParam(event, 'network');
  const hash = getRouterParam(event, 'hash');
  return await fetchTransactionDetail(network, hash);
});
