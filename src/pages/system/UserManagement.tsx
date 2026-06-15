import { useState, useMemo } from 'react';
import {
  UserPlus,
  Upload,
  Download,
  Search,
  Filter,
  Edit2,
  KeyRound,
  Power,
  Trash2,
  X,
  Camera,
  Shield,
  MapPin,
  Users,
  Phone,
  Mail,
  CalendarDays,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react';
import DataCard from '@/components/ui/DataCard';
import Badge from '@/components/ui/Badge';
import { districts, teams } from '@/data/mockData';
import { cn } from '@/lib/utils';

type UserRole = 'admin' | 'supervisor' | 'technician' | 'worker';
type UserStatus = 'active' | 'disabled';

interface ExtendedUser {
  id: number;
  avatar: string;
  realName: string;
  username: string;
  role: UserRole;
  teamId?: number;
  districtIds: number[];
  phone: string;
  email: string;
  status: UserStatus;
  lastLogin: string;
  createdAt: string;
  expireAt?: string;
  forceChangePassword: boolean;
}

const roleConfig: Record<UserRole, { label: string; color: string; bgClass: string; borderClass: string; icon: LucideIcon }> = {
  admin: { label: '管理员', color: '#a855f7', bgClass: 'bg-purple-500/15', borderClass: 'border-purple-500/30', icon: Shield },
  supervisor: { label: '主管', color: '#f59e0b', bgClass: 'bg-amber-500/15', borderClass: 'border-amber-500/30', icon: Users },
  technician: { label: '技术员', color: '#3b82f6', bgClass: 'bg-blue-500/15', borderClass: 'border-blue-500/30', icon: Shield },
  worker: { label: '护工', color: '#10b981', bgClass: 'bg-emerald-500/15', borderClass: 'border-emerald-500/30', icon: Users },
};

const avatarColors = [
  'from-forest-500 to-emerald-600',
  'from-blue-500 to-indigo-600',
  'from-amber-500 to-orange-600',
  'from-purple-500 to-violet-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-teal-600',
];

const generateMockUsers = (): ExtendedUser[] => {
  const baseNames = ['张建国', '李明华', '王志强', '赵秀兰', '刘德伟', '陈淑芬', '杨文博', '黄丽娟',
    '周国华', '吴秋萍', '徐海涛', '孙美玲', '胡建平', '朱雅琴', '郭志远', '何晓梅',
    '高文斌', '林彩凤', '罗永强', '郑玉华', '梁建华', '谢明辉', '宋春梅', '唐卫东'];
  const roles: UserRole[] = ['admin', 'supervisor', 'supervisor', 'technician', 'technician', 'technician', 'worker', 'worker', 'worker', 'worker', 'worker', 'worker'];
  const statuses: UserStatus[] = ['active', 'active', 'active', 'active', 'active', 'active', 'active', 'disabled', 'active', 'active', 'active', 'active'];

  return baseNames.slice(0, 18).map((name, i) => {
    const role = roles[i % roles.length];
    const pinyinPrefix = ['zhang', 'li', 'wang', 'zhao', 'liu', 'chen', 'yang', 'huang', 'zhou', 'wu', 'xu', 'sun', 'hu', 'zhu', 'guo', 'he', 'gao', 'lin'];
    const username = `${pinyinPrefix[i] || 'user'}${String(i + 1).padStart(2, '0')}`;
    const phone = `138${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`;
    const year = 2024 + Math.floor(i / 9);
    const month = String(((i * 3) % 12) + 1).padStart(2, '0');
    const day = String(((i * 7) % 28) + 1).padStart(2, '0');
    const loginH = String(((i * 4) % 24)).padStart(2, '0');
    const loginM = String(((i * 13) % 60)).padStart(2, '0');

    return {
      id: i + 1,
      avatar: '',
      realName: name,
      username,
      role,
      teamId: role !== 'admin' ? (i % 3) + 1 : undefined,
      districtIds: role === 'admin'
        ? districts.map(d => d.id)
        : role === 'supervisor'
          ? [districts[i % districts.length].id, districts[(i + 1) % districts.length].id]
          : [districts[i % districts.length].id],
      phone,
      email: `${username}@greenland.com`,
      status: statuses[i % statuses.length],
      lastLogin: `2026-06-${String(16 - (i % 10)).padStart(2, '0')} ${loginH}:${loginM}`,
      createdAt: `${year}-${month}-${day}`,
      expireAt: i % 4 === 3 ? `2026-12-${day}` : undefined,
      forceChangePassword: i % 5 === 0,
    };
  });
};

export default function UserManagement() {
  const [users, setUsers] = useState<ExtendedUser[]>(generateMockUsers());
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all');
  const [teamFilter, setTeamFilter] = useState<number | 'all'>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ExtendedUser | null>(null);

  const [resetTarget, setResetTarget] = useState<ExtendedUser | null>(null);
  const [toggleTarget, setToggleTarget] = useState<ExtendedUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExtendedUser | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'info'; msg: string } | null>(null);

  const [form, setForm] = useState<Partial<ExtendedUser> & { password?: string }>({
    realName: '', username: '', password: '', phone: '', email: '',
    role: 'worker', teamId: undefined, districtIds: [], status: 'active',
    expireAt: '', forceChangePassword: false,
  });

  const showToast = (type: 'success' | 'info', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 2200);
  };

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = !searchTerm ||
        u.realName.includes(searchTerm) ||
        u.username.includes(searchTerm) ||
        u.phone.includes(searchTerm);
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const matchStatus = statusFilter === 'all' || u.status === statusFilter;
      const matchTeam = teamFilter === 'all' || u.teamId === teamFilter;
      return matchSearch && matchRole && matchStatus && matchTeam;
    });
  }, [users, searchTerm, roleFilter, statusFilter, teamFilter]);

  const stats = useMemo(() => ({
    total: users.length,
    active: users.filter(u => u.status === 'active').length,
    disabled: users.filter(u => u.status === 'disabled').length,
    byRole: {
      admin: users.filter(u => u.role === 'admin').length,
      supervisor: users.filter(u => u.role === 'supervisor').length,
      technician: users.filter(u => u.role === 'technician').length,
      worker: users.filter(u => u.role === 'worker').length,
    },
  }), [users]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({
      realName: '', username: '', password: 'Green@2026', phone: '', email: '',
      role: 'worker', teamId: undefined, districtIds: [], status: 'active',
      expireAt: '', forceChangePassword: true,
    });
    setDrawerOpen(true);
  };

  const openEdit = (u: ExtendedUser) => {
    setEditingUser(u);
    setForm({ ...u });
    setDrawerOpen(true);
  };

  const handleSubmit = () => {
    if (!form.realName || !form.username) return;

    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...form, id: u.id } as ExtendedUser : u));
      showToast('success', `用户「${editingUser.realName}」信息已更新`);
    } else {
      const newId = Math.max(...users.map(u => u.id)) + 1;
      const newUser: ExtendedUser = {
        ...form as ExtendedUser,
        id: newId,
        avatar: '',
        lastLogin: '-',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setUsers(prev => [newUser, ...prev]);
      showToast('success', `用户「${form.realName}」创建成功`);
    }
    setDrawerOpen(false);
  };

  const handleResetPassword = () => {
    if (!resetTarget) return;
    showToast('info', `已向「${resetTarget.phone}」发送临时密码短信`);
    setResetTarget(null);
  };

  const handleToggleStatus = () => {
    if (!toggleTarget) return;
    setUsers(prev => prev.map(u => u.id === toggleTarget.id
      ? { ...u, status: u.status === 'active' ? 'disabled' : 'active' }
      : u));
    showToast('success', toggleTarget.status === 'active'
      ? `用户「${toggleTarget.realName}」已禁用`
      : `用户「${toggleTarget.realName}」已启用`);
    setToggleTarget(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
    showToast('info', `用户「${deleteTarget.realName}」已删除`);
    setDeleteTarget(null);
  };

  const getDistrictNames = (ids: number[]) => ids.map(id => districts.find(d => d.id === id)?.name).filter(Boolean).join('、');
  const getTeamName = (id?: number) => id ? teams.find(t => t.id === id)?.name : '-';

  return (
    <div className="space-y-5 relative">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif-sc">用户管理</h1>
          <p className="text-sm text-slate-400 mt-1">系统账号、角色权限与人员信息管理</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        {[
          { label: '用户总数', value: stats.total, icon: Users, color: '#3b82f6', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
          { label: '正常启用', value: stats.active, icon: Power, color: '#10b981', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
          { label: '已禁用', value: stats.disabled, icon: X, color: '#64748b', bg: 'bg-slate-500/10', border: 'border-slate-500/20' },
          { label: '主管+技术员', value: stats.byRole.supervisor + stats.byRole.technician, icon: Shield, color: '#f59e0b', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
          { label: '护工人数', value: stats.byRole.worker, icon: Users, color: '#a855f7', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className={cn(
              'glass-card p-4 flex items-center gap-4 hover:scale-[1.01] transition-all duration-300',
              s.border
            )}>
              <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center shrink-0', s.bg)}>
                <Icon className="w-6 h-6" style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">{s.label}</p>
                <p className="text-2xl font-bold tabular-nums font-serif-sc mt-0.5" style={{ color: s.color }}>
                  {s.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <DataCard
        subtitle={`共 ${filteredUsers.length} 位用户`}
        icon={Users}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={openCreate} className="btn-primary text-xs !py-1.5 !px-3">
              <UserPlus className="w-3.5 h-3.5" />
              新增用户
            </button>
            <button
              onClick={() => showToast('info', '批量导入功能开发中')}
              className="btn-secondary text-xs !py-1.5 !px-3"
            >
              <Upload className="w-3.5 h-3.5" />
              批量导入
            </button>
            <button
              onClick={() => showToast('info', '用户列表导出中...')}
              className="btn-secondary text-xs !py-1.5 !px-3"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
          </div>
        }
      >
        <div className="px-5 py-3 border-b border-slate-700/40 bg-slate-800/20 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-slate-400 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">筛选:</span>
          </div>
          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value as UserRole | 'all')}
            className="select-field !py-1.5 text-xs min-w-[100px]"
          >
            <option value="all">全部角色</option>
            {(Object.keys(roleConfig) as UserRole[]).map(r => (
              <option key={r} value={r}>{roleConfig[r].label}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as UserStatus | 'all')}
            className="select-field !py-1.5 text-xs min-w-[100px]"
          >
            <option value="all">全部状态</option>
            <option value="active">启用中</option>
            <option value="disabled">已禁用</option>
          </select>
          <select
            value={teamFilter}
            onChange={e => setTeamFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="select-field !py-1.5 text-xs min-w-[130px]"
          >
            <option value="all">全部班组</option>
            {teams.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <div className="ml-auto relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="搜索姓名/账号/电话..."
              className="input-field pl-9 !py-1.5 text-xs w-56"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-700 text-slate-500"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-auto scrollbar-thin" style={{ maxHeight: 560 }}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 table-header">
              <tr className="text-slate-400 text-xs">
                <th className="text-left py-3 px-4 font-medium">用户</th>
                <th className="text-left py-3 px-4 font-medium">账号</th>
                <th className="text-left py-3 px-4 font-medium">角色</th>
                <th className="text-left py-3 px-4 font-medium">所属班组</th>
                <th className="text-left py-3 px-4 font-medium">管辖区域</th>
                <th className="text-left py-3 px-4 font-medium">联系方式</th>
                <th className="text-center py-3 px-4 font-medium">状态</th>
                <th className="text-left py-3 px-4 font-medium">最近登录</th>
                <th className="text-center py-3 px-4 font-medium w-[150px]">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u, idx) => {
                const rc = roleConfig[u.role];
                const RoleIcon = rc.icon;
                const avatarColor = avatarColors[u.id % avatarColors.length];
                return (
                  <tr key={u.id} className={cn('table-row group', idx % 2 === 0 && 'bg-slate-800/20')}>
                    <td className="table-cell px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-9 h-9 rounded-full bg-gradient-to-br flex items-center justify-center text-sm font-bold text-white border-2 border-slate-700/50 shrink-0 shadow-md',
                          avatarColor
                        )}>
                          {u.realName.slice(0, 1)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-100">{u.realName}</p>
                          {u.forceChangePassword && (
                            <p className="text-[10px] text-amber-400 flex items-center gap-1 mt-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              需首次改密
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell px-4">
                      <span className="text-xs font-mono text-slate-300 bg-slate-800/60 px-2 py-0.5 rounded border border-slate-700/40">
                        @{u.username}
                      </span>
                    </td>
                    <td className="table-cell px-4">
                      <span className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold',
                        rc.bgClass, rc.borderClass
                      )} style={{ color: rc.color }}>
                        <RoleIcon className="w-3 h-3" />
                        {rc.label}
                      </span>
                    </td>
                    <td className="table-cell px-4 text-xs text-slate-300">
                      {getTeamName(u.teamId)}
                    </td>
                    <td className="table-cell px-4">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {u.districtIds.slice(0, 3).map(did => {
                          const d = districts.find(x => x.id === did);
                          return (
                            <span key={did} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/40 text-slate-300 border border-slate-600/30">
                              {d?.name}
                            </span>
                          );
                        })}
                        {u.districtIds.length > 3 && (
                          <span className="text-[10px] text-slate-500">+{u.districtIds.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell px-4">
                      <div className="space-y-0.5">
                        <p className="text-xs text-slate-300 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="tabular-nums">{u.phone}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate max-w-[160px]">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{u.email}</span>
                        </p>
                      </div>
                    </td>
                    <td className="table-cell px-4 text-center">
                      {u.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          <span className="relative inline-flex w-1.5 h-1.5">
                            <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                            <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          </span>
                          启用
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-500/15 text-slate-400 border border-slate-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                          禁用
                        </span>
                      )}
                    </td>
                    <td className="table-cell px-4">
                      <span className="text-xs font-mono text-slate-400">{u.lastLogin}</span>
                    </td>
                    <td className="table-cell px-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 transition-all"
                          title="编辑"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setResetTarget(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-amber-500/10 transition-all"
                          title="重置密码"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setToggleTarget(u)}
                          className={cn(
                            'p-1.5 rounded-lg transition-all',
                            u.status === 'active'
                              ? 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
                              : 'text-emerald-500/70 hover:text-emerald-400 hover:bg-emerald-500/10'
                          )}
                          title={u.status === 'active' ? '禁用' : '启用'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-500">
                    <Users className="w-12 h-12 mx-auto opacity-30 mb-3" />
                    <p>没有找到匹配的用户</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </DataCard>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-[520px] max-w-full h-full bg-slate-900 border-l border-slate-700/60 shadow-2xl animate-slide-in-right flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/50 bg-slate-800/40 shrink-0">
              <div>
                <h3 className="text-lg font-bold text-slate-100 font-serif-sc">
                  {editingUser ? '编辑用户' : '新增用户'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingUser ? `修改「${editingUser.realName}」的账号信息` : '创建新的系统用户账号'}
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-6">
              <div className="flex items-center gap-4">
                <div className={cn(
                  'relative w-20 h-20 rounded-2xl bg-gradient-to-br flex items-center justify-center text-2xl font-bold text-white shadow-lg border-2 border-slate-700',
                  editingUser ? avatarColors[editingUser.id % avatarColors.length] : 'from-forest-500 to-emerald-600'
                )}>
                  {(form.realName || editingUser?.realName || '?').slice(0, 1)}
                  <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-slate-300 hover:bg-slate-600 hover:text-white transition-colors shadow-md">
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate-500 font-medium mb-1">头像</p>
                  <p className="text-sm text-slate-300">上传或更换用户头像</p>
                  <p className="text-xs text-slate-600 mt-0.5">支持 JPG/PNG，最大 2MB</p>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-forest-400" />
                  <h4 className="text-sm font-semibold text-slate-200">基本信息</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      姓名 <span className="text-red-400">*</span>
                    </label>
                    <input
                      value={form.realName || ''}
                      onChange={e => setForm({ ...form, realName: e.target.value })}
                      placeholder="请输入真实姓名"
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      用户名 <span className="text-red-400">*</span>
                    </label>
                    <input
                      value={form.username || ''}
                      onChange={e => setForm({ ...form, username: e.target.value })}
                      placeholder="登录账号"
                      className="input-field text-sm"
                      disabled={!!editingUser}
                    />
                  </div>
                  {!editingUser && (
                    <div className="col-span-2">
                      <label className="block text-xs text-slate-400 mb-1.5">
                        初始密码 <span className="text-red-400">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          value={form.password || ''}
                          onChange={e => setForm({ ...form, password: e.target.value })}
                          type="text"
                          className="input-field text-sm flex-1"
                        />
                        <button
                          onClick={() => setForm({ ...form, password: `Green@${Math.random().toString(36).slice(2, 8)}` })}
                          className="btn-secondary text-xs !py-2 whitespace-nowrap"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          随机生成
                        </button>
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      <Phone className="w-3 h-3 inline mr-1" />
                      手机号
                    </label>
                    <input
                      value={form.phone || ''}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      placeholder="11位手机号码"
                      className="input-field text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      <Mail className="w-3 h-3 inline mr-1" />
                      邮箱
                    </label>
                    <input
                      value={form.email || ''}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      placeholder="example@domain.com"
                      className="input-field text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-semibold text-slate-200">权限配置</h4>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      角色 <span className="text-red-400">*</span>
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {(Object.keys(roleConfig) as UserRole[]).map(r => {
                        const rc = roleConfig[r];
                        const RI = rc.icon;
                        const selected = form.role === r;
                        return (
                          <button
                            key={r}
                            onClick={() => setForm({ ...form, role: r })}
                            className={cn(
                              'relative p-2.5 rounded-xl border-2 transition-all text-center',
                              selected
                                ? 'border-forest-500/60 bg-forest-500/10 shadow-md shadow-forest-500/10'
                                : 'border-slate-700/50 bg-slate-800/30 hover:border-slate-600 hover:bg-slate-800/50'
                            )}
                          >
                            {selected && (
                              <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-forest-500 flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                            <RI className={cn('w-5 h-5 mx-auto mb-1', selected ? '' : 'opacity-70')} style={{ color: rc.color }} />
                            <p className="text-[11px] font-semibold" style={{ color: selected ? rc.color : '#94a3b8' }}>
                              {rc.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">
                        <Users className="w-3 h-3 inline mr-1" />
                        所属班组
                      </label>
                      <select
                        value={form.teamId ?? ''}
                        onChange={e => setForm({ ...form, teamId: e.target.value ? Number(e.target.value) : undefined })}
                        className="select-field text-sm"
                      >
                        <option value="">请选择班组</option>
                        {teams.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">账号状态</label>
                      <select
                        value={form.status || 'active'}
                        onChange={e => setForm({ ...form, status: e.target.value as UserStatus })}
                        className="select-field text-sm"
                      >
                        <option value="active">正常启用</option>
                        <option value="disabled">账号禁用</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      <MapPin className="w-3 h-3 inline mr-1" />
                      管辖区域（可多选）
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-800/40 border border-slate-700/40">
                      {districts.map(d => {
                        const checked = (form.districtIds || []).includes(d.id);
                        return (
                          <label
                            key={d.id}
                            className={cn(
                              'flex items-center gap-1.5 p-2 rounded-lg cursor-pointer transition-all text-xs',
                              checked
                                ? 'bg-forest-500/15 text-forest-300 border border-forest-500/30'
                                : 'hover:bg-slate-700/40 text-slate-400 border border-transparent'
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const ids = new Set(form.districtIds || []);
                                checked ? ids.delete(d.id) : ids.add(d.id);
                                setForm({ ...form, districtIds: Array.from(ids) });
                              }}
                              className="sr-only"
                            />
                            <div className={cn(
                              'w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0',
                              checked ? 'bg-forest-500 border-forest-500' : 'border-slate-600'
                            )}>
                              {checked && <Check className="w-2.5 h-2.5 text-white" />}
                            </div>
                            <span>{d.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="divider" />

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <CalendarDays className="w-4 h-4 text-purple-400" />
                  <h4 className="text-sm font-semibold text-slate-200">高级设置</h4>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">账号有效期</label>
                    <input
                      type="date"
                      value={form.expireAt || ''}
                      onChange={e => setForm({ ...form, expireAt: e.target.value })}
                      className="input-field text-sm"
                    />
                    <p className="text-[10px] text-slate-600 mt-1">留空表示永久有效</p>
                  </div>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/40 border border-slate-700/40 cursor-pointer hover:bg-slate-800/60 transition-colors">
                    <div className={cn(
                      'w-10 h-6 rounded-full p-0.5 transition-all duration-300 relative',
                      form.forceChangePassword ? 'bg-forest-500' : 'bg-slate-700'
                    )}>
                      <div className={cn(
                        'w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                        form.forceChangePassword ? 'translate-x-4' : 'translate-x-0'
                      )} />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-slate-200">强制首次登录修改密码</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">用户首次登录系统时将被要求重置密码</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.forceChangePassword || false}
                      onChange={e => setForm({ ...form, forceChangePassword: e.target.checked })}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="shrink-0 px-6 py-4 border-t border-slate-700/50 bg-slate-800/40 flex items-center justify-between gap-3">
              <button
                onClick={() => setDrawerOpen(false)}
                className="btn-secondary text-sm !py-2"
              >
                取消
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => showToast('info', '已重置表单')}
                  className="btn-secondary text-sm !py-2"
                >
                  重置
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!form.realName || !form.username}
                  className="btn-primary text-sm !py-2"
                >
                  <Check className="w-4 h-4" />
                  {editingUser ? '保存修改' : '创建用户'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {resetTarget && (
        <Modal
          title="重置密码"
          icon={<KeyRound className="w-5 h-5 text-amber-400" />}
          onClose={() => setResetTarget(null)}
          onConfirm={handleResetPassword}
          confirmText="发送短信"
          confirmClass="btn-primary"
        >
          <p className="text-sm text-slate-300 mb-3">
            确定要重置用户 <span className="font-semibold text-amber-400">「{resetTarget.realName}」</span> 的密码？
          </p>
          <p className="text-xs text-slate-500">系统将向该用户手机 <span className="font-mono text-slate-300">{resetTarget.phone}</span> 发送临时密码短信。</p>
        </Modal>
      )}

      {toggleTarget && (
        <Modal
          title={toggleTarget.status === 'active' ? '禁用账号' : '启用账号'}
          icon={<Power className={cn('w-5 h-5', toggleTarget.status === 'active' ? 'text-red-400' : 'text-emerald-400')} />}
          onClose={() => setToggleTarget(null)}
          onConfirm={handleToggleStatus}
          confirmText={toggleTarget.status === 'active' ? '确认禁用' : '确认启用'}
          confirmClass={toggleTarget.status === 'active' ? 'btn-danger' : 'btn-success'}
        >
          <p className="text-sm text-slate-300">
            确定要<span className={toggleTarget.status === 'active' ? 'text-red-400' : 'text-emerald-400'}>
              {toggleTarget.status === 'active' ? '禁用' : '启用'}
            </span>用户
            <span className="font-semibold text-slate-100 mx-1">「{toggleTarget.realName}」</span>
            的账号？
          </p>
          {toggleTarget.status === 'active' && (
            <p className="text-xs text-slate-500 mt-2">禁用后该用户将无法登录系统。</p>
          )}
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="删除用户"
          icon={<Trash2 className="w-5 h-5 text-rose-400" />}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          confirmText="确认删除"
          confirmClass="btn-danger"
        >
          <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/8 border border-red-500/20">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-slate-300">
                此操作将永久删除用户 <span className="font-semibold text-red-400">「{deleteTarget.realName}」</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">账号删除后无法恢复，关联数据将解除绑定。请确认是否继续？</p>
            </div>
          </div>
        </Modal>
      )}

      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 z-[100] flex items-center gap-2 px-4 py-3 rounded-xl border shadow-2xl animate-slide-in-right',
          toast.type === 'success'
            ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-300'
            : 'bg-slate-800/95 border-slate-600/50 text-slate-200'
        )}>
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
          )}
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}
    </div>
  );
}

function Modal({
  title, icon, children, onClose, onConfirm, confirmText, confirmClass,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  confirmText: string;
  confirmClass: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-900 rounded-2xl border border-slate-700/60 shadow-2xl animate-fade-in-up overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-700/50 flex items-center justify-between bg-slate-800/50">
          <div className="flex items-center gap-2">
            {icon}
            <h3 className="text-base font-bold text-slate-100 font-serif-sc">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        <div className="px-5 py-3.5 border-t border-slate-700/50 bg-slate-800/30 flex justify-end gap-2">
          <button onClick={onClose} className="btn-secondary text-sm !py-1.5">取消</button>
          <button onClick={onConfirm} className={cn(confirmClass, 'text-sm !py-1.5')}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
