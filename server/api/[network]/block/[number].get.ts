import { defineEventHandler, getRouterParam } from 'h3';
import { fetchBlockDetail } from '../../../utils/explorerService';

export default defineEventHandler(async (event) => {
  const network = getRouterParam(event, 'network');
  const number = getRouterParam(event, 'number');
  return await fetchBlockDetail(network, number);
});
