import { useState, useMemo, useEffect } from 'react';
import {
  Shield,
  Save,
  RefreshCw,
  Copy,
  Settings2,
  Eye,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Download,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
  X,
  Clock,
  User,
  type LucideIcon,
} from 'lucide-react';
import DataCard from '@/components/ui/DataCard';
import Badge from '@/components/ui/Badge';
import { districts } from '@/data/mockData';
import { cn } from '@/lib/utils';

type PermissionKey = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'special';
type RoleKey = 'worker' | 'technician' | 'supervisor' | 'admin';
type DataScope = 'all' | 'district' | 'team';

interface Module {
  id: string;
  name: string;
  group: string;
  icon?: LucideIcon;
  permissions: PermissionKey[];
}

interface PermissionMatrix {
  [role: string]: {
    [moduleId: string]: {
      [key in PermissionKey]?: boolean;
    };
  };
}

interface RoleDef {
  key: RoleKey;
  name: string;
  description: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  defaultDataScope: DataScope;
  defaultDistricts: number[];
}

interface PermissionLog {
  id: number;
  operator: string;
  avatarChar: string;
  time: string;
  action: string;
  roleName: string;
  moduleName: string;
  permission: string;
  type: 'grant' | 'revoke' | 'data_scope' | 'reset';
}

const roles: RoleDef[] = [
  {
    key: 'worker', name: '护工',
    description: '一线养护作业人员',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15', borderClass: 'border-emerald-500/30', textClass: 'text-emerald-400',
    defaultDataScope: 'team', defaultDistricts: [],
  },
  {
    key: 'technician', name: '技术员',
    description: '病虫害鉴定与技术支持',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15', borderClass: 'border-blue-500/30', textClass: 'text-blue-400',
    defaultDataScope: 'district', defaultDistricts: [1],
  },
  {
    key: 'supervisor', name: '片区主管',
    description: '片区养护管理与工单审批',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/15', borderClass: 'border-amber-500/30', textClass: 'text-amber-400',
    defaultDataScope: 'district', defaultDistricts: [1, 2],
  },
  {
    key: 'admin', name: '系统管理员',
    description: '系统全局管理权限',
    color: '#a855f7',
    bgClass: 'bg-purple-500/15', borderClass: 'border-purple-500/30', textClass: 'text-purple-400',
    defaultDataScope: 'all', defaultDistricts: districts.map(d => d.id),
  },
];

const modules: Module[] = [
  { id: 'dashboard', name: '首页大屏', group: '概览', permissions: ['view', 'export'] },
  { id: 'greenland', name: '绿地管理', group: '绿地养护', permissions: ['view', 'create', 'edit', 'delete', 'export'] },
  { id: 'plants', name: '植物台账', group: '绿地养护', permissions: ['view', 'create', 'edit', 'delete', 'export'] },
  { id: 'workorders', name: '养护工单', group: '作业管理', permissions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
  { id: 'pest_disease', name: '病虫害告警', group: '作业管理', permissions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'special'] },
  { id: 'equipment', name: '设备管理', group: '设备维修', permissions: ['view', 'create', 'edit', 'delete', 'export'] },
  { id: 'repair_orders', name: '维修工单', group: '设备维修', permissions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
  { id: 'cost_center', name: '成本中心', group: '财务结算', permissions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'special'] },
  { id: 'system_users', name: '系统-用户管理', group: '系统管理', permissions: ['view', 'create', 'edit', 'delete', 'export'] },
  { id: 'system_permissions', name: '系统-权限配置', group: '系统管理', permissions: ['view', 'edit', 'special'] },
  { id: 'system_logs', name: '系统-操作日志', group: '系统管理', permissions: ['view', 'export'] },
];

const moduleGroups = Array.from(new Set(modules.map(m => m.group)));

const permissionLabels: Record<PermissionKey, { label: string; icon: LucideIcon; title: string }> = {
  view: { label: '查看', icon: Eye, title: '查看数据' },
  create: { label: '新增', icon: Plus, title: '创建记录' },
  edit: { label: '编辑', icon: Edit3, title: '修改记录' },
  delete: { label: '删除', icon: Trash2, title: '删除记录' },
  approve: { label: '审批', icon: CheckCircle2, title: '审批工单' },
  export: { label: '导出', icon: Download, title: '导出数据' },
  special: { label: '特殊', icon: Sparkles, title: '特殊操作' },
};

const generateDefaultPermissions = (): PermissionMatrix => {
  const matrix: PermissionMatrix = {};
  roles.forEach(role => {
    matrix[role.key] = {};
    modules.forEach(mod => {
      matrix[role.key][mod.id] = {};
      const level = role.key === 'admin' ? 3
        : role.key === 'supervisor' ? 2
        : role.key === 'technician' ? 1 : 0;
      mod.permissions.forEach(p => {
        if (role.key === 'admin') {
          matrix[role.key][mod.id][p] = true;
        } else if (role.key === 'supervisor') {
          matrix[role.key][mod.id][p] = mod.group === '系统管理' ? p === 'view' : p !== 'special';
        } else if (role.key === 'technician') {
          matrix[role.key][mod.id][p] = ['view', 'create', 'edit', 'export'].includes(p) &&
            !['system_users', 'system_permissions'].includes(mod.id);
        } else {
          matrix[role.key][mod.id][p] = p === 'view' &&
            !['system_users', 'system_permissions', 'system_logs', 'cost_center'].includes(mod.id);
        }
      });
    });
  });
  return matrix;
};

const generateLogs = (): PermissionLog[] => {
  const operators = [
    { name: '系统管理员', char: '管' },
    { name: '李明主管', char: '李' },
    { name: '王技术员', char: '王' },
  ];
  const actionTemplates: { mod: string; perm: string; act: 'grant' | 'revoke' }[] = [
    { mod: '养护工单', perm: '审批', act: 'grant' },
    { mod: '病虫害告警', perm: '特殊操作', act: 'grant' },
    { mod: '维修工单', perm: '删除', act: 'revoke' },
    { mod: '成本中心', perm: '编辑', act: 'grant' },
    { mod: '用户管理', perm: '新增', act: 'grant' },
    { mod: '权限配置', perm: '特殊操作', act: 'grant' },
    { mod: '设备管理', perm: '导出', act: 'grant' },
    { mod: '绿地管理', perm: '删除', act: 'revoke' },
    { mod: '植物台账', perm: '编辑', act: 'grant' },
  ];
  const logs: PermissionLog[] = [];
  for (let i = 0; i < 20; i++) {
    const op = operators[i % operators.length];
    const tpl = actionTemplates[i % actionTemplates.length];
    const hoursAgo = i * 3 + Math.floor(Math.random() * 2);
    const minsAgo = Math.floor(Math.random() * 60);
    const base = new Date('2026-06-16T10:30:00');
    base.setHours(base.getHours() - hoursAgo);
    base.setMinutes(base.getMinutes() - minsAgo);
    const timeStr = `${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')} ${String(base.getHours()).padStart(2, '0')}:${String(base.getMinutes()).padStart(2, '0')}`;
    logs.push({
      id: 20 - i,
      operator: op.name,
      avatarChar: op.char,
      time: timeStr,
      action: tpl.act === 'grant' ? '授予' : '撤销',
      roleName: ['护工', '技术员', '片区主管'][i % 3],
      moduleName: tpl.mod,
      permission: tpl.perm,
      type: i % 15 === 0 ? 'reset' : i % 10 === 0 ? 'data_scope' : tpl.act,
    });
  }
  return logs;
};

export default function PermissionsConfig() {
  const [selectedRole, setSelectedRole] = useState<RoleKey>('supervisor');
  const [permissions, setPermissions] = useState<PermissionMatrix>(generateDefaultPermissions);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [editingRole, setEditingRole] = useState<RoleKey | null>(null);
  const [editRoleName, setEditRoleName] = useState('');
  const [roleDataScope, setRoleDataScope] = useState<Record<RoleKey, DataScope>>({
    worker: 'team', technician: 'district', supervisor: 'district', admin: 'all',
  });
  const [roleDistricts, setRoleDistricts] = useState<Record<RoleKey, number[]>>({
    worker: [],
    technician: [1],
    supervisor: [1, 2, 3],
    admin: districts.map(d => d.id),
  });
  const [logs] = useState<PermissionLog[]>(generateLogs);
  const [hasChanges, setHasChanges] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [copyFrom, setCopyFrom] = useState<RoleKey | null>(null);

  const currentRole = roles.find(r => r.key === selectedRole)!;
  const currentPerms = permissions[selectedRole] || {};

  useEffect(() => {
    if (editingRole) {
      const r = roles.find(x => x.key === editingRole);
      setEditRoleName(r?.name || '');
    }
  }, [editingRole]);

  const togglePermission = (moduleId: string, perm: PermissionKey) => {
    setHasChanges(true);
    setPermissions(prev => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [moduleId]: {
          ...prev[selectedRole][moduleId],
          [perm]: !prev[selectedRole]?.[moduleId]?.[perm],
        },
      },
    }));
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      next.has(group) ? next.delete(group) : next.add(group);
      return next;
    });
  };

  const saveRoleName = () => {
    if (editRoleName.trim() && editingRole) {
      const idx = roles.findIndex(r => r.key === editingRole);
      if (idx >= 0) roles[idx].name = editRoleName.trim();
      setHasChanges(true);
    }
    setEditingRole(null);
  };

  const handleSave = () => {
    setSavedFlash(true);
    setHasChanges(false);
    setTimeout(() => setSavedFlash(false), 2000);
  };

  const handleReset = () => {
    setPermissions(generateDefaultPermissions());
    setRoleDataScope({ worker: 'team', technician: 'district', supervisor: 'district', admin: 'all' });
    setRoleDistricts({
      worker: [], technician: [1], supervisor: [1, 2, 3], admin: districts.map(d => d.id),
    });
    setHasChanges(false);
  };

  const handleCopy = () => {
    if (copyFrom && copyFrom !== selectedRole) {
      setPermissions(prev => ({ ...prev, [selectedRole]: JSON.parse(JSON.stringify(prev[copyFrom])) }));
      setRoleDataScope(prev => ({ ...prev, [selectedRole]: prev[copyFrom] }));
      setRoleDistricts(prev => ({ ...prev, [selectedRole]: [...prev[copyFrom]] }));
      setHasChanges(true);
    }
    setCopyFrom(null);
  };

  const toggleDistrict = (role: RoleKey, districtId: number) => {
    setHasChanges(true);
    setRoleDistricts(prev => {
      const ids = new Set(prev[role]);
      ids.has(districtId) ? ids.delete(districtId) : ids.add(districtId);
      return { ...prev, [role]: Array.from(ids) };
    });
  };

  const usedPermissions = useMemo(() => {
    const set = new Set<PermissionKey>();
    modules.forEach(m => m.permissions.forEach(p => set.add(p)));
    return Array.from(set);
  }, []);

  const permissionStats = useMemo(() => {
    let total = 0;
    let granted = 0;
    modules.forEach(m => {
      m.permissions.forEach(p => {
        total++;
        if (currentPerms[m.id]?.[p]) granted++;
      });
    });
    return { total, granted, pct: total ? Math.round(granted / total * 100) : 0 };
  }, [currentPerms]);

  const modulesByGroup = useMemo(() => {
    const m: Record<string, Module[]> = {};
    moduleGroups.forEach(g => m[g] = modules.filter(mod => mod.group === g));
    return m;
  }, []);

  return (
    <div className="space-y-5 relative">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc">权限配置</h1>
          <p className="text-sm text-slate-400 mt-1">角色权限矩阵 · 数据权限范围 · 操作审计</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 glass-card px-5 py-3">
        <div className="flex items-center gap-3">
          <Shield className={cn('w-5 h-5', currentRole.textClass)} />
          <div>
            <p className="text-sm text-slate-300 font-medium">
              当前编辑角色：
              <span className={cn('font-bold ml-1', currentRole.textClass)}>{currentRole.name}</span>
            </p>
            <p className="text-xs text-slate-500">{currentRole.description}</p>
          </div>
          <div className="mx-4 flex items-center gap-2">
            <div className="w-28 h-2 rounded-full bg-slate-700/60 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${permissionStats.pct}%`, backgroundColor: currentRole.color }}
              />
            </div>
            <span className="text-xs font-mono" style={{ color: currentRole.color }}>
              {permissionStats.granted}/{permissionStats.total} ({permissionStats.pct}%)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setCopyFrom(copyFrom === null ? selectedRole : null)}
              className={cn(
                'btn-secondary text-xs !py-1.5 !px-3',
                copyFrom && 'ring-2 ring-forest-500/50'
              )}
            >
              <Copy className="w-3.5 h-3.5" />
              {copyFrom ? `复制源: ${roles.find(r => r.key === copyFrom)?.name}` : '复制角色权限'}
            </button>
            {copyFrom && (
              <div className="absolute top-full right-0 mt-1 w-44 bg-slate-800 border border-slate-700/60 rounded-xl shadow-2xl z-20 p-1.5 animate-fade-in-up">
                <p className="text-[10px] text-slate-500 px-2 py-1">选择要复制的源角色:</p>
                {roles.filter(r => r.key !== selectedRole).map(r => (
                  <button
                    key={r.key}
                    onClick={() => { setCopyFrom(r.key); setTimeout(handleCopy, 50); }}
                    className={cn(
                      'w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-2',
                      'hover:bg-slate-700/50 text-slate-300'
                    )}
                  >
                    <span className={cn('w-2 h-2 rounded-full', r.bgClass)} style={{ backgroundColor: r.color }} />
                    {r.name}
                    <ChevronRight className="w-3 h-3 ml-auto opacity-50" />
                  </button>
                ))}
                <div className="border-t border-slate-700/40 mt-1 pt-1">
                  <button
                    onClick={() => setCopyFrom(null)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-700/50"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleReset}
            className="btn-secondary text-xs !py-1.5 !px-3"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            重置默认
          </button>

          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className={cn(
              'text-xs !py-1.5 !px-3 transition-all duration-300',
              savedFlash
                ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/25'
                : 'btn-primary',
              !hasChanges && !savedFlash && 'opacity-60 cursor-not-allowed'
            )}
          >
            {savedFlash ? (
              <>
                <Check className="w-3.5 h-3.5" />
                已保存
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                保存配置
                {hasChanges && <span className="ml-1 w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />}
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <DataCard
          title="角色列表"
          subtitle={`${roles.length} 个角色`}
          icon={Shield}
          className="col-span-2"
        >
          <div className="p-3 space-y-2">
            {roles.map(role => {
              const selected = selectedRole === role.key;
              const editing = editingRole === role.key;
              return (
                <div
                  key={role.key}
                  onClick={() => !editing && setSelectedRole(role.key)}
                  className={cn(
                    'relative rounded-xl p-3 border cursor-pointer transition-all duration-300',
                    selected
                      ? `${role.bgClass} ${role.borderClass} shadow-md`
                      : 'bg-slate-800/30 border-slate-700/40 hover:bg-slate-800/50 hover:border-slate-600/50'
                  )}
                >
                  {selected && (
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full"
                      style={{ backgroundColor: role.color }}
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', role.bgClass)}
                        style={{ borderColor: role.color, borderWidth: 1 }}
                      >
                        <Shield className="w-4 h-4" style={{ color: role.color }} />
                      </div>
                      {editing ? (
                        <div className="flex items-center gap-1 min-w-0">
                          <input
                            value={editRoleName}
                            onChange={e => setEditRoleName(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') saveRoleName();
                              if (e.key === 'Escape') setEditingRole(null);
                            }}
                            autoFocus
                            className="bg-slate-900/80 border border-slate-600 rounded px-1.5 py-0.5 text-sm w-20 text-slate-200 outline-none focus:border-forest-500"
                          />
                          <button
                            onClick={e => { e.stopPropagation(); saveRoleName(); }}
                            className="p-0.5 rounded text-emerald-400 hover:bg-emerald-500/15"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); setEditingRole(null); }}
                            className="p-0.5 rounded text-slate-500 hover:bg-slate-700/50"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 min-w-0">
                          <span className={cn('text-sm font-semibold', role.textClass)}>
                            {role.name}
                          </span>
                          {selected && (
                            <button
                              onClick={e => { e.stopPropagation(); setEditingRole(role.key); }}
                              className="p-0.5 rounded text-slate-500 hover:text-slate-300 hover:bg-slate-700/40 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-tight mb-2">{role.description}</p>
                  {selected && (
                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-700/30">
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: `${role.color}15`,
                          color: role.color,
                          borderColor: `${role.color}40`,
                        }}
                      >
                        数据范围: {roleDataScope[role.key] === 'all' ? '全区' : roleDataScope[role.key] === 'district' ? '指定区域' : '仅班组'}
                      </span>
                      <span className="text-[10px] text-slate-500 ml-auto font-mono">
                        {permissionStats.pct}% 权限
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </DataCard>

        <DataCard
          title="功能权限矩阵"
          subtitle="勾选以授予对应权限"
          icon={Settings2}
          className="col-span-7"
        >
          <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 520 }}>
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-20 table-header">
                <tr className="text-slate-400 text-xs">
                  <th className="text-left py-3 px-4 font-medium sticky left-0 bg-slate-800/95 z-30 min-w-[180px]">
                    功能模块
                  </th>
                  {usedPermissions.map(p => {
                    const { label, icon: PI, title } = permissionLabels[p];
                    return (
                      <th key={p} className="text-center py-3 px-2 font-medium min-w-[70px]" title={title}>
                        <div className="flex flex-col items-center gap-1">
                          <PI className="w-4 h-4" />
                          <span>{label}</span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {moduleGroups.map(group => {
                  const collapsed = collapsedGroups.has(group);
                  const groupModules = modulesByGroup[group];
                  return (
                    <>
                      <tr
                        key={`g-${group}`}
                        className="bg-slate-800/60 border-y border-slate-700/40 cursor-pointer hover:bg-slate-800/80 transition-colors"
                        onClick={() => toggleGroup(group)}
                      >
                        <td colSpan={usedPermissions.length + 1} className="py-2 px-4 sticky left-0 bg-slate-800/80">
                          <div className="flex items-center gap-2">
                            {collapsed ? <ChevronRight className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                            <span className="text-xs font-bold text-slate-300 tracking-wider">{group}</span>
                            <span className="text-[10px] text-slate-600">
                              {groupModules.length} 个模块
                            </span>
                          </div>
                        </td>
                      </tr>

                      {!collapsed && groupModules.map((mod, idx) => {
                        const modPerms = currentPerms[mod.id] || {};
                        return (
                          <tr
                            key={mod.id}
                            className={cn(
                              'table-row group',
                              idx % 2 === 0 && 'bg-slate-800/15'
                            )}
                          >
                            <td className="table-cell px-4 sticky left-0 bg-[#0f172a] group-hover:bg-slate-800/40 z-10">
                              <span className="text-xs font-medium text-slate-200 pl-5">{mod.name}</span>
                            </td>
                            {usedPermissions.map(p => {
                              const enabled = mod.permissions.includes(p);
                              const checked = !!modPerms[p];
                              return (
                                <td key={p} className="text-center py-2.5 px-2">
                                  {enabled ? (
                                    <button
                                      onClick={() => togglePermission(mod.id, p)}
                                      className={cn(
                                        'w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-200',
                                        checked
                                          ? 'border-transparent shadow-md scale-110'
                                          : 'border-slate-600/60 hover:border-slate-500 hover:bg-slate-700/40'
                                      )}
                                      style={checked ? { backgroundColor: currentRole.color, boxShadow: `0 0 12px ${currentRole.color}50` } : {}}
                                    >
                                      {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                    </button>
                                  ) : (
                                    <span className="text-slate-700 text-lg leading-none">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataCard>

        <div className="col-span-3 space-y-4">
          <DataCard
            title="数据权限范围"
            subtitle={`${currentRole.name} · 可访问数据范围`}
            icon={Settings2}
          >
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <p className="text-xs text-slate-500 font-medium">选择可见范围:</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'all' as DataScope, label: '全区' },
                    { key: 'district' as DataScope, label: '指定区域' },
                    { key: 'team' as DataScope, label: '仅班组' },
                  ].map(opt => {
                    const sel = roleDataScope[selectedRole] === opt.key;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => {
                          setHasChanges(true);
                          setRoleDataScope(prev => ({ ...prev, [selectedRole]: opt.key }));
                          if (opt.key === 'all') {
                            setRoleDistricts(prev => ({ ...prev, [selectedRole]: districts.map(d => d.id) }));
                          }
                        }}
                        className={cn(
                          'relative px-2 py-2 rounded-xl text-xs font-semibold border transition-all',
                          sel
                            ? `${currentRole.bgClass} ${currentRole.borderClass} shadow-md`
                            : 'bg-slate-800/40 border-slate-700/40 text-slate-400 hover:bg-slate-800/60 hover:border-slate-600'
                        )}
                      >
                        {sel && (
                          <div className="absolute top-1 right-1 w-3 h-3 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: currentRole.color }}>
                            <Check className="w-2 h-2 text-white" strokeWidth={4} />
                          </div>
                        )}
                        <span className={sel ? currentRole.textClass : ''}>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {roleDataScope[selectedRole] === 'district' && (
                <div className="space-y-2 animate-fade-in">
                  <p className="text-xs text-slate-500 font-medium">指定管辖区域:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {districts.map(d => {
                      const checked = roleDistricts[selectedRole].includes(d.id);
                      return (
                        <label
                          key={d.id}
                          className={cn(
                            'flex items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-all text-xs border',
                            checked
                              ? `${currentRole.bgClass} ${currentRole.borderClass}`
                              : 'bg-slate-800/40 border-slate-700/30 hover:bg-slate-800/60'
                          )}
                        >
                          <div className={cn(
                            'w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0',
                            checked ? '' : 'border-slate-600'
                          )}
                            style={checked ? { backgroundColor: currentRole.color, borderColor: currentRole.color } : {}}
                          >
                            {checked && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
                          </div>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDistrict(selectedRole, d.id)}
                            className="sr-only"
                          />
                          <span className={checked ? currentRole.textClass : 'text-slate-300'}>{d.name}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-600">
                      已选 {roleDistricts[selectedRole].length}/{districts.length} 个区域
                    </span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setHasChanges(true);
                          setRoleDistricts(prev => ({ ...prev, [selectedRole]: districts.map(d => d.id) }));
                        }}
                        className="text-[10px] text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded hover:bg-slate-700/40"
                      >
                        全选
                      </button>
                      <button
                        onClick={() => {
                          setHasChanges(true);
                          setRoleDistricts(prev => ({ ...prev, [selectedRole]: [] }));
                        }}
                        className="text-[10px] text-slate-400 hover:text-slate-200 px-1.5 py-0.5 rounded hover:bg-slate-700/40"
                      >
                        清空
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {roleDataScope[selectedRole] === 'team' && (
                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/30 animate-fade-in">
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    护工角色默认只能查看 <span className="text-forest-400 font-semibold">本人所属班组</span> 的相关工单、设备和作业数据，系统会自动根据班组归属过滤。
                  </p>
                </div>
              )}

              {roleDataScope[selectedRole] === 'all' && (
                <div className="p-3 rounded-xl border animate-fade-in"
                  style={{
                    backgroundColor: `${currentRole.color}10`,
                    borderColor: `${currentRole.color}30`,
                  }}>
                  <p className="text-[11px] leading-relaxed" style={{ color: currentRole.color }}>
                    管理员拥有 <span className="font-bold">全部区域的完整访问权限</span>，不受数据隔离限制。
                  </p>
                </div>
              )}
            </div>
          </DataCard>

          <DataCard
            title="操作日志"
            subtitle="最近 20 条权限变更记录"
            icon={Clock}
          >
            <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 320 }}>
              <div className="relative">
                <div className="absolute left-6 top-4 bottom-4 w-px bg-gradient-to-b from-slate-700/80 via-slate-700/50 to-transparent" />
                <div className="p-3 space-y-3">
                  {logs.map((log, idx) => {
                    const avatarColors = ['from-forest-500 to-emerald-600', 'from-blue-500 to-indigo-600', 'from-amber-500 to-orange-600', 'from-purple-500 to-violet-600'];
                    return (
                      <div
                        key={log.id}
                        className="relative pl-10 group animate-fade-in"
                        style={{ animationDelay: `${idx * 25}ms` }}
                      >
                        <div className={cn(
                          'absolute left-0 top-1 w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold text-white shadow-md border-2 border-slate-800 bg-gradient-to-br',
                          avatarColors[idx % avatarColors.length]
                        )}>
                          {log.avatarChar}
                        </div>

                        <div className={cn(
                          'rounded-xl p-2.5 border transition-all',
                          'bg-slate-800/40 border-slate-700/30 group-hover:bg-slate-800/70 group-hover:border-slate-600/40'
                        )}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-slate-200">{log.operator}</span>
                            <span className="text-[10px] text-slate-500 font-mono">{log.time}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[11px]">
                            {log.type === 'reset' ? (
                              <>
                                <Badge variant="default" size="sm">重置</Badge>
                                <span className="text-slate-400">
                                  角色 <span className="text-purple-400 font-medium">{log.roleName}</span> 的配置
                                </span>
                              </>
                            ) : log.type === 'data_scope' ? (
                              <>
                                <Badge variant="info" size="sm">数据范围</Badge>
                                <span className="text-slate-400">
                                  修改了 <span className="text-amber-400 font-medium">{log.roleName}</span> 的数据权限
                                </span>
                              </>
                            ) : (
                              <>
                                <Badge
                                  size="sm"
                                  variant={log.type === 'grant' ? 'success' : 'danger'}
                                >
                                  {log.action}
                                </Badge>
                                <span className="text-slate-400">
                                  <span className="text-slate-300 font-medium">{log.permission}</span> 权限
                                </span>
                                <span className="text-slate-500">给</span>
                                <span className="text-blue-400 font-medium">{log.roleName}</span>
                                <span className="text-slate-500">·</span>
                                <span className="text-slate-400">{log.moduleName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </DataCard>
        </div>
      </div>

      {savedFlash && (
        <div className="fixed bottom-6 right-6 z-[100] flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-950/90 border border-emerald-500/30 text-emerald-300 shadow-2xl animate-slide-in-right">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-medium">权限配置已保存成功</span>
        </div>
      )}
    </div>
  );
}
