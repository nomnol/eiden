import { describe, expect, it } from 'vitest';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import SearchBar from '../../app/components/SearchBar.vue';

describe('SearchBar', () => {
  it('updates hint as user types and displays validation error for invalid input', async () => {
    const wrapper = await mountSuspended(SearchBar, {
      props: {
        network: 'eth'
      }
    });

    const input = wrapper.find('input[type="search"]');
    await input.setValue('21450820');
    expect(wrapper.find('.search-bar__hint').text()).toBe('Block Number');

    await input.setValue('not-valid-input');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.find('.search-bar__error').exists()).toBe(true);
    expect(wrapper.find('.search-bar__error').text()).toContain('Unrecognized format');
  });
});
