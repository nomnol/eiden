import { describe, expect, it } from 'vitest';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import SplashScreen from '../../app/components/SplashScreen.vue';

describe('SplashScreen', () => {
  it('renders brand text and emits removeSplashScreen on click', async () => {
    const wrapper = await mountSuspended(SplashScreen);

    expect(wrapper.text().toLowerCase()).toContain('eiden block');
    await wrapper.find('.splash-screen').trigger('click');
    expect(wrapper.emitted('removeSplashScreen')).toBeTruthy();
  });
});
