import React from 'react'
import { type24, type20_mobile } from '../../styles/typography'

function Services() {
  const groups = [
    {
      title: 'Digital design',
      items: [
        { number: '1', label: 'Custom Websites' },
        { number: '2', label: 'Branding' },
        { number: '3', label: 'Interaction design' },
        { number: '4', label: 'Visual Storytelling' }
      ]
    },
    {
      title: 'AI Workflow',
      items: [
        { number: '5', label: 'Discovery' },
        { number: '6', label: 'Art Direction' },
        { number: '7', label: 'Visual system' },
        { number: '8', label: 'Copywriting' }
      ]
    },
    {
      title: 'No Code',
      items: [
        { number: '9', label: 'Website building' },
        { number: '10', label: 'Vibecoding' },
        { number: '11', label: 'Prototyping' }
      ]
    },
    {
      title: 'Creative design',
      items: [
        { number: '12', label: 'Pitch deck' },
        { number: '13', label: 'Email marketing' }
      ]
    },
    {
      title: 'Product design',
      items: [
        { number: '14', label: 'Mobile & web apps' },
        { number: '15', label: 'Design system' }
      ]
    }
  ] as const

  const desktopText = { ...type24, color: '#000000', margin: 0 } as const

  const mobileText = { ...type20_mobile, color: '#000000', margin: 0 } as const

  const fullDivider = (key: string, marginTop = '0') => (
    <div
      key={key}
      style={{
        height: '1px',
        backgroundColor: '#000000',
        width: '100%',
        marginTop
      }}
    />
  )

  const lineStyle = {
    height: '1px' as const,
    minHeight: '1px' as const,
    backgroundColor: '#000000',
    width: '100%',
    display: 'block' as const
  }

  let mobileRow = 1
  const mobileElements: React.ReactNode[] = []

  mobileElements.push(
    <div key="m-title" style={{ gridColumn: '1 / 7', gridRow: mobileRow }}>
      <p style={mobileText}>Services</p>
    </div>
  )
  mobileRow += 1
  mobileElements.push(
    <div key="m-header-div" style={{ gridColumn: '1 / 7', gridRow: mobileRow, marginTop: '0.5rem', marginBottom: '0.5rem', ...lineStyle }} />
  )
  mobileRow += 1

  groups.forEach((group, groupIdx) => {
    if (groupIdx > 0) {
      mobileElements.push(
        <div key={`m-cat-div-${group.title}`} style={{ gridColumn: '1 / 7', gridRow: mobileRow, marginBottom: '0.5rem', ...lineStyle }} />
      )
      mobileRow += 1
    }
    mobileElements.push(
      <div key={`m-cat-${group.title}`} style={{ gridColumn: '1 / 7', gridRow: mobileRow, paddingTop: '0', paddingBottom: '0.5rem' }}>
        <p style={mobileText}>{group.title}</p>
      </div>
    )
    mobileRow += 1

    group.items.forEach((item, idx) => {
      if (idx > 0) {
        mobileElements.push(
          <div key={`m-item-div-${group.title}-${item.number}`} style={{ gridColumn: '3 / 7', gridRow: mobileRow, ...lineStyle }} />
        )
        mobileRow += 1
      }
      mobileElements.push(
        <p key={`m-num-${group.title}-${item.number}`} style={{ ...mobileText, gridColumn: '3 / 4', gridRow: mobileRow, paddingTop: '0.5rem', paddingBottom: '0.5rem' }}>
          {item.number}
        </p>
      )
      mobileElements.push(
        <p key={`m-lbl-${group.title}-${item.number}`} style={{ ...mobileText, gridColumn: '4 / 7', gridRow: mobileRow, paddingTop: '0.5rem', paddingBottom: '0.5rem' }}>
          {item.label}
        </p>
      )
      mobileRow += 1
    })
  })

  return (
    <section className="relative services">
      {/* Mobile + Tablet (<lg): grid achatado, categoria 1/7, número 3/4, label 4/7 */}
      <div className="lg:hidden">
        <div className="grid-12">
          {mobileElements}
        </div>
      </div>

      {/* Desktop (>=lg) */}
      <div className="hidden lg:block">
        <div className="grid-12">
          <div style={{ gridColumn: '1 / 13' }}>
            <p style={desktopText}>Services</p>
          </div>
          <div style={{ gridColumn: '1 / 13', marginTop: '1rem' }}>{fullDivider('d-header')}</div>

          <div style={{ gridColumn: '1 / 13' }}>
            {groups.map((group, groupIdx) => (
              <div key={group.title}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(12, 1fr)',
                    gap: '1.25rem',
                    height: 'fit-content'
                  }}
                >
                  {/* Categoria (esquerda) */}
                  <div style={{ gridColumn: '1 / 7', paddingTop: '0.5rem', paddingBottom: '0.5rem' }}>
                    <p style={desktopText}>{group.title}</p>
                  </div>

                  {/* Itens (direita) */}
                  <div style={{ gridColumn: '7 / 13' }}>
                    {group.items.map((item, idx) => (
                      <div
                        key={item.number}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(6, 1fr)',
                          columnGap: '1.25rem',
                          alignItems: 'center',
                          paddingTop: '0.5rem',
                          paddingBottom: '0.5rem',
                          borderTop: idx === 0 ? 'none' : '1px solid #000000'
                        }}
                      >
                        <div style={{ gridColumn: '1 / 4' }}>
                          <p style={desktopText}>{item.number}</p>
                        </div>
                        <div style={{ gridColumn: '4 / 7' }}>
                          <p style={desktopText}>{item.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Separisória full width entre grupos (como no Figma) */}
                {groupIdx < groups.length - 1 && (
                  fullDivider(`d-sep-${group.title}`)
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Services
