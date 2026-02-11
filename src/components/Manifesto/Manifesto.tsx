import { type24, type64, type20_mobile, type32_mobile } from '../../styles/typography'

function Manifesto() {
  const desktopHeaderText = { ...type24, color: '#000000', margin: 0 } as const

  const mobileHeaderText = { ...type20_mobile, color: '#000000', margin: 0 } as const

  const desktopBodyText = { ...type64, color: '#000000', margin: 0 } as const

  const mobileBodyText = { ...type32_mobile, color: '#000000', margin: 0 } as const

  const manifestoText =
    "Design, for me, is a way of communicating with intention. It’s where structure, form and context come together to express an idea with precision and character. I work by translating concepts into systems, shaping how a brand speaks, moves and presents itself over time. These systems are flexible enough to scale, while staying consistent and recognizable. The goal is to create work that feels cohesive, distinctive and memorable. AI supports research, exploration and speed, while concept, tone and judgment remain human."

  const fullDivider = (key: string) => (
    <div
      key={key}
      style={{
        height: '1px',
        backgroundColor: '#000000',
        width: '100%'
      }}
    />
  )

  return (
    <section className="relative manifesto">
      {/* Mobile + Tablet (<lg): mesmo grid-12, margem 1rem */}
      <div className="lg:hidden">
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 7' }}>
            <p style={mobileHeaderText}>Manifesto</p>
          </div>
          <div style={{ gridColumn: '1 / 7', marginTop: '1rem' }}>{fullDivider('m-header')}</div>
          <div style={{ gridColumn: '1 / 7', marginTop: '1rem' }}>
            <p className="manifesto-text" style={mobileBodyText}>
              {manifestoText}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop (>=lg) */}
      <div className="hidden lg:block">
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 13' }}>
            <p style={desktopHeaderText}>Manifesto</p>
          </div>
          <div style={{ gridColumn: '1 / 13', marginTop: '1rem' }}>
            {fullDivider('d-header')}
          </div>
          <div style={{ gridColumn: '1 / 13', marginTop: '1rem' }}>
            <p className="manifesto-text" style={desktopBodyText}>
              {manifestoText}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Manifesto
