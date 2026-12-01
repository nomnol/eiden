import { defineEventHandler, getRouterParam } from 'h3';
import { fetchAddressDetail } from '../../../utils/explorerService';

export default defineEventHandler(async (event) => {
  const network = getRouterParam(event, 'network');
  const address = getRouterParam(event, 'address');
  return await fetchAddressDetail(network, address);
});
