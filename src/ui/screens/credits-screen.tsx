import { PageScreen } from '../components/page-screen.tsx'

const CREDITS = [
  ['Jeu', 'Royaume Labs'],
  ['Rendu 3D', 'Three.js'],
  ['Interface', 'React et Base UI'],
  ['Police', 'VT323'],
]

/** @param {{ onBack: () => void }} props */
export function CreditsScreen({ onBack }: { onBack: () => void }) {
  return (
    <PageScreen title="CRÉDITS" subtitle="Pixel Siege 3D" onBack={onBack}>
      <dl className="ui-list">
        {CREDITS.map(([role, name]) => (
          <div key={role}>
            <dt>{role}</dt>
            <dd>{name}</dd>
          </div>
        ))}
      </dl>
    </PageScreen>
  )
}
