import { SetStateAction, useState } from 'react'
import { Button } from '../components/button.tsx'
import { Dialog } from '../components/dialog.tsx'
import { TextField } from '../components/text-field.tsx'

/**
 * Coordinate prompt of the missile launcher.
 *
 * @param {{
 *   limit: number,
 *   position: { x: number, z: number },
 *   onFire: (target: { x: number, z: number }) => void,
 *   onCancel: () => void,
 * }} props `limit` is the largest coordinate of the map, either way.
 */
export function MissileTargeting({ limit, position, onFire, onCancel }: {
    limit: number
    position: { x: number; z: number }
    onFire: (target: { x: number; z: number }) => void
    onCancel: () => void
  }) {
  const [x, setX] = useState('')
  const [z, setZ] = useState('')
  const bounds = { type: 'number', min: -limit, max: limit, required: true }

  // The native `required`, `min` and `max` block anything off the map.
  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault()
    onFire({ x: Number(x), z: Number(z) })
  }

  return (
    <Dialog
      title="Lance-missiles"
      subtitle={`Coordonnées de la cible, entre ${-limit} et ${limit}. Vous êtes en X ${position.x} · Z ${position.z}.`}
      onClose={onCancel}
    >
      <form className="missile-targeting" onSubmit={handleSubmit}>
        <TextField
          label="X"
          {...bounds}
          value={x}
          onChange={(event: { target: { value: SetStateAction<string> } }) => setX(event.target.value)}
          data-autofocus
        />
        <TextField
          label="Z"
          {...bounds}
          value={z}
          onChange={(event: { target: { value: SetStateAction<string> } }) => setZ(event.target.value)}
        />
        <Button type="submit" variant="primary">
          Tirer
        </Button>
        <Button onClick={onCancel}>Annuler</Button>
      </form>
    </Dialog>
  )
}
