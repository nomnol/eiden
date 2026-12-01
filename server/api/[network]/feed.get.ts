import { defineEventHandler, getRouterParam } from 'h3';
import { fetchFeed } from '../../utils/explorerService';

export default defineEventHandler(async (event) => {
  const network = getRouterParam(event, 'network');
  return await fetchFeed(network);
});
