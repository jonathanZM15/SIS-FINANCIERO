import { useState, useEffect } from 'react';
import { configApi } from '../api/config';
import type { Category, IncomeSource } from '../types';
import { Plus, Trash2, Edit2, Wallet, Tags, X } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { IconPicker } from '../components/IconPicker';
import { CategoryIcon } from '../utils/iconMap';
import { ListSkeleton } from '../components/Skeleton';

export default function ConfigurationPage() {
  const [activeTab, setActiveTab] = useState<'categories' | 'sources' | 'types'>('categories');
  const [categories, setCategories] = useState<Category[]>([]);
  const [sources, setSources] = useState<IncomeSource[]>([]);
  const [transactionTypes, setTransactionTypes] = useState<import('../types').TransactionType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Formularios
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'ingreso' | 'gasto' | 'prestamo' | 'ahorro'>('gasto');
  const [newCatColor, setNewCatColor] = useState('#6366f1');
  const [newCatIcon, setNewCatIcon] = useState('tag');

  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceType, setNewSourceType] = useState<'fijo' | 'variable'>('fijo');

  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeKind, setNewTypeKind] = useState<'ingreso' | 'gasto' | 'prestamo' | 'ahorro'>('gasto');
  const [newTypeSchema, setNewTypeSchema] = useState<any[]>([{ name: '', type: 'string', required: false }]);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);

  // Deletion state
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'category' | 'source' | 'transactionType', title: string, message: string } | null>(null);

  const resetForms = () => {
    setEditingId(null);
    setNewCatName('');
    setNewCatType('gasto');
    setNewCatColor('#6366f1');
    setNewCatIcon('tag');
    setNewSourceName('');
    setNewSourceType('fijo');
    setNewTypeName('');
    setNewTypeKind('gasto');
    setNewTypeSchema([{ name: '', type: 'string', required: false }]);
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [cats, srcs, types] = await Promise.all([
        configApi.getCategories(),
        configApi.getSources(),
        configApi.getTransactionTypes()
      ]);
      setCategories(cats);
      setSources(srcs);
      setTransactionTypes(types);
    } catch (e: any) {
      setError(e.message || 'Error cargando datos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        nombre: newCatName,
        tipo: newCatType,
        color: newCatColor,
        icono: newCatIcon
      };
      if (editingId) {
        const updated = await configApi.updateCategory(editingId, data);
        setCategories(categories.map(c => c.id === editingId ? updated : c));
      } else {
        const cat = await configApi.createCategory(data);
        setCategories([cat, ...categories]);
      }
      resetForms();
    } catch (e: any) {
      setError(e.message || 'Error guardando categoría');
    }
  };

  const executeDelete = async () => {
    if (!itemToDelete) return;
    try {
      if (itemToDelete.type === 'category') {
        await configApi.deleteCategory(itemToDelete.id);
        setCategories(categories.filter(c => c.id !== itemToDelete.id));
      } else if (itemToDelete.type === 'source') {
        await configApi.deleteSource(itemToDelete.id);
        setSources(sources.filter(s => s.id !== itemToDelete.id));
      } else if (itemToDelete.type === 'transactionType') {
        await configApi.deleteTransactionType(itemToDelete.id);
        setTransactionTypes(transactionTypes.filter(t => t.id !== itemToDelete.id));
      }
      if (editingId === itemToDelete.id) resetForms();
    } catch (e: any) {
      setError(e.message || 'Error eliminando el elemento');
    } finally {
      setItemToDelete(null);
    }
  };

  const confirmDeleteCategory = (id: string, name: string) => {
    setItemToDelete({
      id,
      type: 'category',
      title: 'Eliminar Categoría',
      message: `¿Estás seguro de eliminar la categoría "${name}"?`
    });
  };

  const handleSaveSource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        nombre: newSourceName,
        tipo: newSourceType
      };
      if (editingId) {
        const updated = await configApi.updateSource(editingId, data);
        setSources(sources.map(s => s.id === editingId ? updated : s));
      } else {
        const source = await configApi.createSource(data);
        setSources([source, ...sources]);
      }
      resetForms();
    } catch (e: any) {
      setError(e.message || 'Error guardando fuente de ingreso');
    }
  };

  const handleToggleSourceActive = async (source: IncomeSource) => {
    try {
      const updated = await configApi.updateSource(source.id, { activo: !source.activo });
      setSources(sources.map(s => s.id === source.id ? updated : s));
    } catch (e: any) {
      setError(e.message || 'Error actualizando fuente');
    }
  };

  const confirmDeleteSource = (id: string, name: string) => {
    setItemToDelete({
      id,
      type: 'source',
      title: 'Eliminar Fuente',
      message: `¿Estás seguro de eliminar la fuente de ingreso "${name}"?`
    });
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const validSchema = newTypeSchema.filter(s => s.name.trim() !== '');
      const data = {
        nombre: newTypeName,
        tipo: newTypeKind,
        schema_json: validSchema
      };
      if (editingId) {
        const updated = await configApi.updateTransactionType(editingId, data);
        setTransactionTypes(transactionTypes.map(t => t.id === editingId ? updated : t));
      } else {
        const type = await configApi.createTransactionType(data);
        setTransactionTypes([type, ...transactionTypes]);
      }
      resetForms();
    } catch (e: any) {
      setError(e.message || 'Error guardando tipo de transacción');
    }
  };

  const confirmDeleteType = (id: string, name: string) => {
    setItemToDelete({
      id,
      type: 'transactionType',
      title: 'Eliminar Tipo de Transacción',
      message: `¿Estás seguro de eliminar el tipo de transacción "${name}"? No podrás hacerlo si ya tiene movimientos.`
    });
  };

  const updateSchemaField = (index: number, field: string, value: any) => {
    const newSchema = [...newTypeSchema];
    newSchema[index] = { ...newSchema[index], [field]: value };
    setNewTypeSchema(newSchema);
  };

  if (isLoading) return (
    <div className="space-y-8 page-enter">
      <h1 className="text-3xl font-bold text-white tracking-tight">Configuración</h1>
      <ListSkeleton rows={5} />
    </div>
  );

  return (
    <div className="space-y-8 page-enter">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Configuración</h1>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-lg flex items-center justify-between text-rose-400">
          <p className="text-sm">{error}</p>
          <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-800/50 p-1 rounded-xl w-fit">
        <button
          onClick={() => { setActiveTab('categories'); resetForms(); }}
          className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'categories' ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
          }`}
        >
          <Tags className="w-4 h-4" />
          Categorías
        </button>
        <button
          onClick={() => { setActiveTab('sources'); resetForms(); }}
          className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'sources' ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
          }`}
        >
          <Wallet className="w-4 h-4" />
          Fuentes de Ingreso
        </button>
        <button
          onClick={() => { setActiveTab('types'); resetForms(); }}
          className={`flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg transition-all ${
            activeTab === 'types' ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
          }`}
        >
          <Edit2 className="w-4 h-4" />
          Tipos de Transacción
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
        {/* Lado izquierdo: Lista */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-700">
              <h2 className="text-lg font-semibold text-white">
                {activeTab === 'categories' ? 'Tus Categorías' : activeTab === 'sources' ? 'Tus Fuentes de Ingreso' : 'Tus Tipos de Transacción'}
              </h2>
            </div>
            
            <div className="divide-y divide-slate-700/50 max-h-[600px] overflow-y-auto">
              {activeTab === 'categories' && categories.length === 0 && (
                <div className="p-8 text-center text-slate-500">No hay categorías configuradas.</div>
              )}
              {activeTab === 'sources' && sources.length === 0 && (
                <div className="p-8 text-center text-slate-500">No hay fuentes de ingreso configuradas.</div>
              )}
              {activeTab === 'types' && transactionTypes.length === 0 && (
                <div className="p-8 text-center text-slate-500">No hay tipos de transacción configurados.</div>
              )}

              {activeTab === 'categories' && categories.map(cat => (
                <div key={cat.id} className="p-4 flex items-center justify-between hover:bg-slate-700/20 transition-colors">
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-inner"
                      style={{ backgroundColor: cat.color + '20', color: cat.color }} // 20 hex for 12% opacity roughly
                    >
                      <CategoryIcon name={cat.icono} className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-slate-200">{cat.nombre}</h3>
                      <p className="text-xs text-slate-400 capitalize">{cat.tipo}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => {
                        setEditingId(cat.id);
                        setNewCatName(cat.nombre);
                        setNewCatType(cat.tipo);
                        setNewCatColor(cat.color || '#6366f1');
                        setNewCatIcon(cat.icono || 'tag');
                      }}
                      className="p-2 text-slate-500 hover:text-white hover:bg-slate-600 rounded-lg transition-colors"
                      title="Editar categoría"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => confirmDeleteCategory(cat.id, cat.nombre)}
                      className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="Eliminar categoría"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {activeTab === 'sources' && sources.map(src => (
                <div key={src.id} className="p-4 flex items-center justify-between hover:bg-slate-700/20 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-medium text-slate-200">{src.nombre}</h3>
                      <p className="text-xs text-slate-400 capitalize">{src.tipo}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center cursor-pointer">
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          className="sr-only"
                          checked={src.activo}
                          onChange={() => handleToggleSourceActive(src)}
                        />
                        <div className={`block w-10 h-6 rounded-full transition-colors ${src.activo ? 'bg-indigo-500' : 'bg-slate-600'}`}></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${src.activo ? 'transform translate-x-4' : ''}`}></div>
                      </div>
                      <span className="ml-3 text-xs font-medium text-slate-400 w-12">
                        {src.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </label>
                    <button 
                      onClick={() => {
                        setEditingId(src.id);
                        setNewSourceName(src.nombre);
                        setNewSourceType(src.tipo);
                      }}
                      className="p-2 text-slate-500 hover:text-white hover:bg-slate-600 rounded-lg transition-colors"
                      title="Editar fuente"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => confirmDeleteSource(src.id, src.nombre)}
                      className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="Eliminar fuente"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {activeTab === 'types' && transactionTypes.map(type => (
                <div key={type.id} className="p-4 hover:bg-slate-700/20 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                        <Edit2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-slate-200">{type.nombre}</h3>
                        <p className="text-xs text-slate-400 capitalize">{type.tipo}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => {
                          setEditingId(type.id);
                          setNewTypeName(type.nombre);
                          setNewTypeKind(type.tipo);
                          setNewTypeSchema(type.schema_json?.length ? type.schema_json : [{ name: '', type: 'string', required: false }]);
                        }}
                        className="p-2 text-slate-500 hover:text-white hover:bg-slate-600 rounded-lg transition-colors"
                        title="Editar tipo"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => confirmDeleteType(type.id, type.nombre)}
                        className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="Eliminar tipo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {type.schema_json.length > 0 && (
                    <div className="ml-14 flex flex-wrap gap-2">
                      {type.schema_json.map((field: any, idx: number) => (
                        <span key={idx} className="px-2 py-1 text-[10px] uppercase font-bold tracking-wide rounded bg-slate-700 text-slate-300">
                          {field.name} ({field.type}) {field.required && <span className="text-rose-400 ml-1">*</span>}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Lado derecho: Formularios de creación */}
        <div className="lg:col-span-1">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-sm sticky top-8">
            <h2 className="text-lg font-semibold text-white mb-6">
              Nueva {activeTab === 'categories' ? 'Categoría' : activeTab === 'sources' ? 'Fuente de Ingreso' : 'Tipo de Transacción'}
            </h2>
            
            {activeTab === 'categories' && (
              <form onSubmit={handleSaveCategory} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    placeholder="Ej. Transporte"
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Tipo</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    value={newCatType}
                    onChange={e => setNewCatType(e.target.value as any)}
                  >
                    <option value="gasto">Gasto</option>
                    <option value="ingreso">Ingreso</option>
                    <option value="prestamo">Préstamo</option>
                    <option value="ahorro">Ahorro</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-400 mb-1">Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="w-10 h-10 rounded cursor-pointer bg-slate-900 border border-slate-700 p-1"
                        value={newCatColor}
                        onChange={e => setNewCatColor(e.target.value)}
                      />
                      <span className="text-sm text-slate-400 uppercase font-mono">{newCatColor}</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-slate-400 mb-1.5">Ícono</label>
                    <IconPicker value={newCatIcon} onChange={setNewCatIcon} />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {editingId ? <><Edit2 className="w-4 h-4" /> Guardar Cambios</> : <><Plus className="w-4 h-4" /> Añadir Categoría</>}
                  </button>
                  {editingId && (
                    <button type="button" onClick={resetForms} className="px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'sources' && (
              <form onSubmit={handleSaveSource} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Nombre de la Fuente</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    placeholder="Ej. Salario, Freelance..."
                    value={newSourceName}
                    onChange={e => setNewSourceName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Naturaleza</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    value={newSourceType}
                    onChange={e => setNewSourceType(e.target.value as any)}
                  >
                    <option value="fijo">Ingreso Fijo (Ej. Salario)</option>
                    <option value="variable">Ingreso Variable (Ej. Ventas)</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {editingId ? <><Edit2 className="w-4 h-4" /> Guardar Cambios</> : <><Plus className="w-4 h-4" /> Añadir Fuente</>}
                  </button>
                  {editingId && (
                    <button type="button" onClick={resetForms} className="px-4 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'types' && (
              <form onSubmit={handleSaveType} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Nombre del Tipo</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    placeholder="Ej. Gasto de Vehículo"
                    value={newTypeName}
                    onChange={e => setNewTypeName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Tipo de Movimiento</label>
                  <select
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-indigo-500"
                    value={newTypeKind}
                    onChange={e => setNewTypeKind(e.target.value as any)}
                  >
                    <option value="gasto">Gasto</option>
                    <option value="ingreso">Ingreso</option>
                    <option value="prestamo">Préstamo</option>
                    <option value="ahorro">Ahorro</option>
                  </select>
                </div>
                
                <div className="pt-2">
                  <label className="block text-sm font-medium text-slate-400 mb-3 flex items-center justify-between">
                    <span>Campos Dinámicos (Opcional)</span>
                    <button 
                      type="button" 
                      onClick={() => setNewTypeSchema([...newTypeSchema, { name: '', type: 'string', required: false }])}
                      className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Añadir Campo
                    </button>
                  </label>
                  
                  <div className="space-y-3">
                    {newTypeSchema.map((field, idx) => (
                      <div key={idx} className="bg-slate-900 rounded-xl border border-slate-700 p-3 space-y-3">
                        {/* Fila 1: Nombre del campo */}
                        <input
                          type="text"
                          placeholder="Nombre del campo (ej: número de factura)"
                          className="w-full bg-transparent text-sm text-white focus:outline-none placeholder:text-slate-600"
                          value={field.name}
                          onChange={e => updateSchemaField(idx, 'name', e.target.value)}
                        />
                        
                        {/* Fila 2: Tipo + Obligatorio + Eliminar */}
                        <div className="flex items-center gap-3 pt-1 border-t border-slate-800">
                          <select 
                            className="bg-slate-800 text-xs text-slate-300 rounded-lg px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:border-indigo-500"
                            value={field.type}
                            onChange={e => updateSchemaField(idx, 'type', e.target.value)}
                          >
                            <option value="string">Texto</option>
                            <option value="number">Número</option>
                            <option value="boolean">Sí / No</option>
                          </select>
                          
                          <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer select-none">
                            <input 
                              type="checkbox" 
                              checked={field.required}
                              onChange={e => updateSchemaField(idx, 'required', e.target.checked)}
                              className="rounded"
                            />
                            Obligatorio
                          </label>
                          
                          <button 
                            type="button"
                            onClick={() => setNewTypeSchema(newTypeSchema.filter((_, i) => i !== idx))}
                            className="ml-auto text-slate-500 hover:text-rose-400 transition-colors"
                            title="Eliminar campo"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors mt-6"
                >
                  <Plus className="w-4 h-4" />
                  Añadir Tipo de Transacción
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
      
      <ConfirmModal
        isOpen={itemToDelete !== null}
        title={itemToDelete?.title || ''}
        message={itemToDelete?.message || ''}
        confirmText="Eliminar"
        onConfirm={executeDelete}
        onCancel={() => setItemToDelete(null)}
      />
    </div>
  );
}
