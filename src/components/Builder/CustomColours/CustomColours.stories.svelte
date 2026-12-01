<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import CustomColours from './CustomColours.svelte';

  const { Story } = defineMeta({
    title: 'Builder/CustomColours',
    component: CustomColours,
    tags: ['autodocs']
  });

  const defaultColours = { light: '#00297e', dark: '#afd6fd' };
</script>

<Story name="Default (collapsed)" args={{ defaultColours }} />
<Story name="With custom colours" args={{ defaultColours, colour: { light: '#1a73e8', dark: '#8ab4f8' } }} />
