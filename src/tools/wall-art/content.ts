// Wall-art copy only. The shell selects content; shared UI does not know tool routes.
import type { WorkspaceContent } from '../../shared/workspace/types.ts';

const wallArtSettings = {
  heading: 'Wall-art settings', description: 'Choose a design or load a project.',
};
const buildPlateSettings = {
  heading: 'Build-plate settings', description: 'Generate a design to set printer limits.',
};

export const WALL_ART_CONTENT = {
  design: {
    heading: 'No model yet', description: 'Use the settings to generate a model.',
    unavailableSections: [wallArtSettings],
  },
  'print-layout': {
    heading: 'No print layout yet', description: 'Confirm printer limits and check fit in Workspace settings.',
    unavailableSections: [buildPlateSettings],
  },
  assembly: {
    heading: 'No assembly guidance yet', description: 'Check fit to match each part to its plate and position.',
    unavailableSections: [],
  },
} satisfies Record<string, WorkspaceContent>;
