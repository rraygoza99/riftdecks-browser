// Lethal Trainer: one-turn Riftbound puzzles. The trainer is a self-contained
// page (src/lethal-trainer/lethal-trainer.html, built from template.html by
// build.py) shown in an iframe so its own styles and scripts stay isolated.
// It loads the card pool live from the Riftcodex API and falls back to the
// bundled list in src/lethal-trainer/data when the API can't be reached.
import trainerHtml from '../lethal-trainer/lethal-trainer.html?raw'

export default function LethalTrainerView() {
  return (
    <iframe
      title="Lethal Trainer"
      srcDoc={trainerHtml}
      style={{ display: 'block', width: '100%', height: 'calc(100vh - 72px)', border: 0 }}
    />
  )
}
