// Shell copy and navigation identity; tool-specific explanations live with the tool.
import type { View } from './state.ts';

export const WORKSPACE_VIEWS: readonly { readonly id: View; readonly label: string }[] = [
  { id: 'design', label: 'Design' },
  { id: 'print-layout', label: 'Print layout' },
  { id: 'assembly', label: 'Assembly' },
];
export const FOUNDATION_AVAILABILITY = 'This view is not available yet. Use Design for wall-art surfaces, local JSON designs, and assembled model exports.';

// Help describes the single application workspace and its real storage behavior.
export const HELP_SECTIONS = [
  { heading: 'Workspace views', text: 'Design, Print layout, and Assembly are views of the wall-art workspace. They are not required steps. Use the view links or your browser’s Back and Forward buttons to move between them.' },
  { heading: 'Display settings', text: 'Open Workspace settings at the bottom to change tips and the Plain or Grid preview background. The grid is decorative, not to scale. These settings and the open panel survive view changes and reset on reload.' },
  { heading: 'Keyboard', text: 'Use Tab and Shift+Tab to move between controls. Skip to workspace moves focus to the main content. Enter activates links and disclosures; native arrow keys change radio choices. In this dialog, Tab stays inside. Escape or the Close button returns focus to the opener. Browser navigation closes the dialog and focuses the new view heading.' },
  { heading: 'Theme storage', text: 'The sun/moon button switches to the opposite theme. System follows your operating system until you choose an override; Use system restores that behavior. Only the theme preference is remembered in this browser; no design is saved. If storage fails, the selected theme still applies for this visit. Use Retry theme storage to try again.' },
  { heading: 'Shape and surface', text: 'New designs use generator 3 with a stepped Wave, curved sides and a per-part plinth. Open Workspace settings to choose a surface, then change Shape and Layout controls. Enter or leave a numeric field to update. Top blend runs from continuous at 0% to stepped at 100%; advanced Planar tops can slope and has no effect at 100%. Invalid input retains the last valid model. Revert to accepted design discards edits.' },
  { heading: 'Scale and seeds', text: 'Surface spacing follows the shorter nominal panel side. Ring and Dome remain circular and can be cropped by the outline. Rotation turns active fields counterclockwise from the front. Layout seed changes irregular cell placement. Surface seed changes Dunes, Ridges and Random without moving cells. Inactive controls remain saved and explain their current effect.' },
  { heading: 'Identification and older designs', text: 'Valid parts that cannot fit underside cuts keep a Map-only ID. Review map-only parts opens the numbered plan. Invalid bare material blocks generation instead. Older files retain their original generator; Preview upgrade to generator 3 requires confirmation and preserves the original until then. Direct generator-1 upgrades add no underside marks.' },
  { heading: 'Design files and exports', text: 'Save design JSON downloads editable parameters; Load design JSON validates before replacing your model. Export STEP, STL, or 3MF prepares only the selected format from the accepted design. Files contain separate parts in assembly positions, not packed build plates. STL uses millimeters. Save your design before reloading; designs are not stored automatically.' },
  { heading: 'Print kit', text: 'Confirm your printer limits and check fit. Use Print layout and Assembly to find parts. Prepare a kit to save plate models and assembly instructions. Check scale and supports in your slicer.' },
] as const;

export const ABOUT_PARAGRAPHS = [
  'Printametric is a personal-use source-available project, not open source.',
  'The license permits individual natural persons to use the software for their own personal, private, noncommercial use, including private self-hosting.',
  'Organizational use, public hosting, commercial use, and selling generated models require separate written permission. The owner retains commercial-hosting rights.',
  'This is a summary. The unchanged LICENSE below is authoritative.',
] as const;
