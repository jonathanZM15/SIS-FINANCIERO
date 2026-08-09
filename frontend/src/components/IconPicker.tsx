import { useState } from 'react';
import { AVAILABLE_ICONS } from '../utils/iconMap';

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = AVAILABLE_ICONS.find(i => i.name === value);
  const SelectedIcon = selected?.component;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-full flex items-center gap-3 px-4 py-2.5 rounded-lg border transition-all text-left
          bg-slate-900 text-slate-200
          ${isOpen
            ? 'border-indigo-500 ring-2 ring-indigo-500/20'
            : 'border-slate-700 hover:border-slate-600'
          }
        `}
      >
        <span className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
          {SelectedIcon
            ? <SelectedIcon className="w-5 h-5 text-indigo-400" />
            : <span className="text-base leading-none">{value}</span>
          }
        </span>
        <span className="text-sm">{selected?.label || 'Seleccionar ícono'}</span>
        <svg className={`w-4 h-4 ml-auto text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          
          {/* Dropdown */}
          <div className="absolute z-20 mt-2 w-full bg-slate-800 border border-slate-700 rounded-xl shadow-2xl p-3 animate-fade-in">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }} className="max-h-56 overflow-y-auto">
              {AVAILABLE_ICONS.map(({ name, label, component: Icon }) => (
                <button
                  key={name}
                  type="button"
                  title={label}
                  onClick={() => { onChange(name); setIsOpen(false); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '10px',
                    borderRadius: '8px',
                    transition: 'all 0.15s',
                    backgroundColor: value === name ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: value === name ? '#818cf8' : '#94a3b8',
                    outline: value === name ? '1px solid rgba(99, 102, 241, 0.3)' : 'none',
                  }}
                  onMouseEnter={e => {
                    if (value !== name) {
                      (e.target as HTMLElement).style.backgroundColor = 'rgba(51, 65, 85, 0.6)';
                      (e.target as HTMLElement).style.color = '#e2e8f0';
                    }
                  }}
                  onMouseLeave={e => {
                    if (value !== name) {
                      (e.target as HTMLElement).style.backgroundColor = 'transparent';
                      (e.target as HTMLElement).style.color = '#94a3b8';
                    }
                  }}
                >
                  <Icon style={{ width: '18px', height: '18px' }} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
