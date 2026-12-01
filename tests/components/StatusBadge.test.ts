import { describe, expect, it } from 'vitest';
import { mountSuspended } from '@nuxt/test-utils/runtime';
import StatusBadge from '../../app/components/StatusBadge.vue';

describe('StatusBadge', () => {
  it('renders label, variant class, and optional pulsing dot', async () => {
    const wrapper = await mountSuspended(StatusBadge, {
      props: {
        variant: 'success',
        label: 'Live',
        dot: true,
        pulse: true
      }
    });

    expect(wrapper.text()).toContain('Live');
    expect(wrapper.classes()).toContain('status-badge_success');
    expect(wrapper.classes()).toContain('status-badge_pulse');
    expect(wrapper.find('.status-badge__dot').exists()).toBe(true);
  });
});
