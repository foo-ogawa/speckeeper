import { defineConfig, mergeSpecs } from 'speckeeper';
import components from './component';

const design = mergeSpecs(components);

export default defineConfig({ models: design.models, specs: design.specs });
