import { useState } from 'react';
import {
  ArrowLeft,
  Upload,
  Bot,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Shield,
  Calendar,
  MapPin,
  User,
  Sparkles,
  Beaker,
  FlaskConical,
  History,
  ThumbsUp,
  Minus,
  type LucideIcon,
} from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  pestAlerts,
  greenlands,
  users,
  type PestAlert,
  type PestAlertStatus,
  type RecheckResult,
} from '@/data/mockData';
import { StatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface FlowStep {
  key: PestAlertStatus | 'reported';
  label: string;
  icon: LucideIcon;
}

const FLOW_STEPS: FlowStep[] = [
  { key: 'reported', label: '上报', icon: Upload },
  { key: 'pending_identify', label: 'AI识别', icon: Bot },
  { key: 'pending_approval', label: '方案审批', icon: Shield },
  { key: 'in_treatment', label: '防治执行', icon: FlaskConical },
  { key: 'pending_recheck', label: '复检确认', icon: Beaker },
  { key: 'closed', label: '闭环', icon: CheckCircle },
];

const STATUS_TO_STEP_INDEX: Record<string, number> = {
  pending_identify: 1,
  identified: 1,
  pending_approval: 2,
  in_treatment: 3,
  pending_recheck: 4,
  closed: 5,
};

const scientificNames: Record<string, string> = {
  '蚜虫': 'Aphidoidea',
  '红蜘蛛': 'Tetranychus cinnabarinus',
  '天牛': 'Cerambycidae',
  '介壳虫': 'Coccoidea',
  '白粉病': 'Erysiphales',
  '黑斑病': 'Alternaria alternata',
  '叶锈病': 'Pucciniales',
  '灰霉病': 'Botrytis cinerea',
  '根腐病': 'Phytophthora',
  '叶斑病': 'Cercospora',
};

const pesticideManufacturers: Record<string, string> = {
  '吡虫啉': '拜耳作物科学',
  '多菌灵': '江苏蓝丰生物',
  '代森锰锌': '陶氏益农',
  '阿维菌素': '河北威远生物',
  '百菌清': '先正达中国',
};

const recheckResultConfig: Record<RecheckResult, { label: string; color: string; bg: string }> = {
  effective: { label: '有效', color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30' },
  partial: { label: '部分有效', color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30' },
  ineffective: { label: '无效', color: 'text-red-400', bg: 'bg-red-500/15 border-red-500/30' },
};

interface SeverityIndicatorProps {
  severity: 'light' | 'medium' | 'severe';
}

function SeverityIndicator({ severity }: SeverityIndicatorProps) {
  const levels = [
    { key: 'light', label: '轻微' },
    { key: 'medium', label: '中等' },
    { key: 'severe', label: '严重' },
  ];
  const activeIndex = levels.findIndex((l) => l.key === severity);

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1.5">
        {levels.map((l, i) => {
          const isActive = i <= activeIndex;
          return (
            <div
              key={l.key}
              className={cn(
                'w-8 h-3.5 rounded-sm transition-all duration-300',
                isActive && l.key === 'light' && 'bg-blue-500 shadow-blue-500/50 shadow-sm',
                isActive && l.key === 'medium' && 'bg-amber-500 shadow-amber-500/50 shadow-sm',
                isActive && l.key === 'severe' && 'bg-red-500 shadow-red-500/50 shadow-sm',
                !isActive && 'bg-slate-700/60'
              )}
            />
          );
        })}
      </div>
      <span className={cn(
        'text-sm font-semibold',
        severity === 'light' && 'text-blue-400',
        severity === 'medium' && 'text-amber-400',
        severity === 'severe' && 'text-red-400'
      )}>
        {levels[activeIndex]?.label}
      </span>
    </div>
  );
}

export default function PestAlertDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const alert = pestAlerts.find((a) => a.id === Number(id)) as PestAlert | undefined;
  const [approvalComment, setApprovalComment] = useState('同意方案，请按标准执行，注意防护措施。');
  const [showApprovalEffect, setShowApprovalEffect] = useState<'approved' | 'rejected' | null>(null);

  if (!alert) {
    return (
      <div className="p-8 text-center text-slate-500">
        <AlertTriangle className="w-16 h-16 mx-auto mb-4 opacity-40" />
        <p>未找到该告警记录</p>
        <button
          onClick={() => navigate('/pest-disease')}
          className="mt-4 btn-secondary"
        >
          返回列表
        </button>
      </div>
    );
  }

  const greenland = greenlands.find((g) => g.id === alert.greenlandId);
  const reporter = users.find((u) => u.id === alert.reporterId);
  const technician = alert.approvalResult?.technicianId
    ? users.find((u) => u.id === alert.approvalResult!.technicianId)
    : null;
  const currentStepIdx = STATUS_TO_STEP_INDEX[alert.status] ?? 0;
  const ai = alert.aiResult;
  const scientific = ai ? scientificNames[ai.pestName] || `${ai.pestName} sp.` : '';

  const handleApproval = (approved: boolean) => {
    setShowApprovalEffect(approved ? 'approved' : 'rejected');
    setTimeout(() => setShowApprovalEffect(null), 1500);
  };

  return (
    <div className="p-4 max-w-[1920px] mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/pest-disease')}
            className="p-2 rounded-lg bg-slate-800/60 border border-slate-700/50 text-slate-400 hover:text-white hover:bg-slate-700/60 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-2">
              告警详情
              <span className="text-base font-mono text-slate-500 font-sans-sc">
                #PA{String(alert.id).padStart(5, '0')}
              </span>
              <StatusBadge status={alert.status} type="pest" />
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              <MapPin className="w-3.5 h-3.5 inline mr-1 text-slate-500" />
              {greenland?.name}
              <span className="mx-2 text-slate-600">·</span>
              <Calendar className="w-3.5 h-3.5 inline mr-1 text-slate-500" />
              上报于 {new Date(alert.createdAt).toLocaleString('zh-CN')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {reporter && (
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/60 rounded-xl border border-slate-700/50">
              <img src={reporter.avatar} alt="" className="w-8 h-8 rounded-full border border-slate-600" />
              <div>
                <p className="text-xs text-slate-500">上报人</p>
                <p className="text-sm text-slate-200 font-medium">{reporter.realName}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            处置流程进度
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {Math.min(currentStepIdx + 1, 6)}/6 节点
          </span>
        </div>
        <div className="relative flex items-center">
          <div className="absolute left-10 right-10 top-[22px] h-1 bg-slate-700/60 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-blue-500 to-emerald-500 rounded-full transition-all duration-700"
              style={{ width: `${(Math.min(currentStepIdx, 5) / 5) * 100}%` }}
            />
          </div>
          <div className="relative z-10 flex items-center justify-between w-full">
            {FLOW_STEPS.map((step, i) => {
              const isDone = i <= currentStepIdx;
              const isCurrent = i === currentStepIdx;
              const Icon = step.icon;
              return (
                <div key={step.key} className="flex flex-col items-center gap-2">
                  <div
                    className={cn(
                      'w-11 h-11 rounded-full flex items-center justify-center border-2 transition-all duration-300',
                      isDone
                        ? 'bg-gradient-to-br from-emerald-600 to-emerald-700 border-emerald-400 text-white shadow-lg shadow-emerald-500/25'
                        : 'bg-slate-800 border-slate-600/50 text-slate-500',
                      isCurrent && 'ring-4 ring-emerald-500/20 scale-110 animate-pulse-slow'
                    )}
                  >
                    {isDone ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={cn(
                      'text-xs font-medium whitespace-nowrap',
                      isDone ? 'text-emerald-400' : isCurrent ? 'text-white' : 'text-slate-500'
                    )}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-5 glass-card p-0 overflow-hidden">
          <div className="panel-header">
            <h3 className="panel-title">
              <Upload className="w-4 h-4 text-amber-400" />
              原始照片与 AI 分析
            </h3>
            <span className="text-xs text-slate-500">对比视图</span>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-400 mb-2 flex items-center gap-1">
                  <CameraIcon className="w-3 h-3" />
                  原始图片
                </p>
                <div className="relative rounded-xl overflow-hidden border border-slate-700/50 aspect-[4/3] bg-slate-900">
                  <img
                    src={alert.photos[0]}
                    alt="原始图片"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-2 flex items-center gap-1">
                  <Bot className="w-3 h-3 text-blue-400" />
                  AI 标注分析
                </p>
                <div className="relative rounded-xl overflow-hidden border border-blue-500/30 aspect-[4/3] bg-slate-900">
                  <img
                    src={alert.photos[0]}
                    alt="AI分析"
                    className="w-full h-full object-cover brightness-90"
                  />
                  {ai && (
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute top-[25%] left-[30%] w-[40%] h-[35%] border-2 border-red-400 rounded-md animate-pulse-slow" style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.3)' }}>
                        <span className="absolute -top-6 left-0 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-sm font-bold">
                          {ai.pestName} {(ai.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300" preserveAspectRatio="none">
                        <path
                          d="M 200 140 L 220 160 L 240 145 L 260 175 L 280 155 L 300 180"
                          stroke="#ef4444"
                          strokeWidth="1.5"
                          fill="none"
                          strokeDasharray="4,3"
                          opacity="0.8"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {alert.photos.length > 1 && (
              <div className="flex gap-2">
                {alert.photos.slice(1).map((p, i) => (
                  <img
                    key={i}
                    src={p}
                    alt=""
                    className="w-16 h-16 rounded-lg object-cover border border-slate-700/50 hover:border-slate-500 cursor-pointer transition-colors"
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-7 space-y-4">
          <div className="glass-card p-0 overflow-hidden">
            <div className="panel-header">
              <h3 className="panel-title">
                <Bot className="w-4 h-4 text-blue-400" />
                AI 识别结果
              </h3>
              {ai && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  置信度 {(ai.confidence * 100).toFixed(1)}%
                </span>
              )}
            </div>
            <div className="p-4">
              {ai ? (
                <>
                  <div className="flex items-start justify-between mb-5">
                    <div>
                      <h2 className="text-2xl font-bold text-white font-serif-sc flex items-center gap-2">
                        {ai.pestName}
                        <PriorityBadge priority={ai.severity} />
                      </h2>
                      <p className="text-sm italic text-slate-500 mt-1 font-serif-sc">
                        {scientific}
                      </p>
                    </div>
                    <SeverityIndicator severity={ai.severity} />
                  </div>

                  <div className="mb-5">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-400">AI 置信度</span>
                      <span className="text-blue-400 font-mono font-bold">{(ai.confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-slate-700/50 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-700"
                        style={{ width: `${ai.confidence * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-700/40 pt-4">
                    <p className="text-xs text-slate-400 mb-2 flex items-center gap-1">
                      <History className="w-3 h-3" />
                      相似历史案例
                    </p>
                    <div className="space-y-2">
                      {[1, 2].map((n) => (
                        <button
                          key={n}
                          className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 border border-slate-700/30 hover:border-blue-500/30 transition-all group text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-700 flex-shrink-0">
                              <img
                                src={`https://picsum.photos/seed/similar${alert.id}${n}/80/80`}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-200 group-hover:text-blue-400 transition-colors">
                                #{String(alert.id - n).padStart(5, '0')} · {ai.pestName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {greenlands[(alert.greenlandId + n) % greenlands.length]?.name} · {2 + n}个月前
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              {(90 - n * 4)}% 有效
                            </span>
                            <span className="text-slate-600 group-hover:text-slate-400">→</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-slate-500">
                  <Bot className="w-12 h-12 mx-auto mb-3 opacity-40 animate-pulse" />
                  <p>AI 正在分析中，请稍候...</p>
                </div>
              )}
            </div>
          </div>

          {ai && ai.recommended.length > 0 && (
            <div className="glass-card p-0 overflow-hidden">
              <div className="panel-header">
                <h3 className="panel-title">
                  <FlaskConical className="w-4 h-4 text-emerald-400" />
                  防治药剂推荐
                </h3>
                <span className="text-xs text-slate-500">AI 智能推荐方案</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="table-header">
                    <tr>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">药剂名称</th>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">规格</th>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">稀释比例</th>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">用量/㎡</th>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">预估成本</th>
                      <th className="table-cell text-left text-xs font-medium text-slate-400">生产厂家</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ai.recommended.map((rec, i) => (
                      <tr key={i} className="table-row">
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <span className={cn(
                              'w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold',
                              i === 0 ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-700/50 text-slate-400'
                            )}>
                              {i === 0 ? '★' : i + 1}
                            </span>
                            <span className="font-medium text-slate-200">{rec.pesticide}</span>
                          </div>
                        </td>
                        <td className="table-cell text-slate-300 text-sm">瓶装 500ml</td>
                        <td className="table-cell">
                          <span className="font-mono text-cyan-400 text-sm">{rec.dilution}</span>
                        </td>
                        <td className="table-cell text-slate-300 text-sm">{rec.dosage}</td>
                        <td className="table-cell">
                          <span className="font-mono text-amber-400 text-sm font-semibold">
                            ¥{rec.estimatedCost.toFixed(2)}
                          </span>
                        </td>
                        <td className="table-cell text-slate-400 text-xs">
                          {pesticideManufacturers[rec.pesticide] || '中国农科院'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="glass-card p-0 overflow-hidden relative">
            {showApprovalEffect && (
              <div className={cn(
                'absolute inset-0 z-20 flex items-center justify-center rounded-xl',
                showApprovalEffect === 'approved' ? 'bg-emerald-500/10' : 'bg-red-500/10'
              )}>
                <div className={cn(
                  'flex items-center gap-2 px-5 py-3 rounded-xl border-2 backdrop-blur-md animate-bounce-in',
                  showApprovalEffect === 'approved'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-red-500/20 border-red-500/50 text-red-300'
                )}>
                  {showApprovalEffect === 'approved' ? (
                    <><CheckCircle className="w-6 h-6" /><span className="font-bold">已通过审批</span></>
                  ) : (
                    <><XCircle className="w-6 h-6" /><span className="font-bold">已驳回方案</span></>
                  )}
                </div>
              </div>
            )}
            <div className="panel-header">
              <h3 className="panel-title">
                <Shield className="w-4 h-4 text-violet-400" />
                方案审批
              </h3>
              {technician && (
                <div className="flex items-center gap-2">
                  <img src={technician.avatar} alt="" className="w-6 h-6 rounded-full" />
                  <span className="text-xs text-slate-400">审批人: {technician.realName}</span>
                </div>
              )}
            </div>
            <div className="p-4 space-y-3">
              <textarea
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                rows={3}
                placeholder="请输入审批意见..."
                className="input-field resize-none text-sm"
              />
              {alert.approvalResult ? (
                <div className={cn(
                  'p-3 rounded-xl border flex items-center justify-between',
                  alert.approvalResult.approved
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-red-500/10 border-red-500/30'
                )}>
                  <div className="flex items-center gap-2">
                    {alert.approvalResult.approved ? (
                      <CheckCircle className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-400" />
                    )}
                    <span className={cn(
                      'text-sm font-medium',
                      alert.approvalResult.approved ? 'text-emerald-400' : 'text-red-400'
                    )}>
                      {alert.approvalResult.approved ? '已审批通过' : '已驳回'}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {alert.approvalResult.comment}
                  </span>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproval(true)}
                    className="btn-success flex-1"
                  >
                    <CheckCircle className="w-4 h-4" />
                    通过方案
                  </button>
                  <button
                    onClick={() => handleApproval(false)}
                    className="btn-danger flex-1"
                  >
                    <XCircle className="w-4 h-4" />
                    驳回
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-0 overflow-hidden">
          <div className="panel-header">
            <h3 className="panel-title">
              <Upload className="w-4 h-4 text-amber-400" />
              上报信息
            </h3>
            <span className="text-xs text-slate-500">{formatDate(alert.createdAt)}</span>
          </div>
          <div className="p-4 space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-700/50 aspect-video bg-slate-900">
              <img src={alert.photos[0]} alt="上报照片" className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-xs text-white">
                <User className="w-3 h-3 inline mr-1" />
                {reporter?.realName}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/30">
              <p className="text-xs text-slate-500 mb-1">上报表述</p>
              <p className="text-sm text-slate-300 leading-relaxed">
                巡检时发现{greenland?.name}区域内植物叶片出现异常斑点和虫洞，疑似病虫害侵袭，
                已拍照记录并上报，请技术人员尽快确认处理。
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card p-0 overflow-hidden">
          <div className="panel-header">
            <h3 className="panel-title">
              <Beaker className="w-4 h-4 text-cyan-400" />
              防治后复检
            </h3>
            {alert.recheckResult ? (
              <span className={cn(
                'text-xs px-2 py-0.5 rounded-full border font-medium',
                recheckResultConfig[alert.recheckResult].bg,
                recheckResultConfig[alert.recheckResult].color
              )}>
                <ThumbsUp className="w-3 h-3 inline mr-1" />
                {recheckResultConfig[alert.recheckResult].label}
              </span>
            ) : (
              <span className="text-xs text-slate-500">待复检</span>
            )}
          </div>
          <div className="p-4 space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-700/50 aspect-video bg-slate-900">
              {alert.recheckPhotos && alert.recheckPhotos.length > 0 ? (
                <img src={alert.recheckPhotos[0]} alt="复检照片" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-600">
                  <Minus className="w-10 h-10 mb-2 opacity-40" />
                  <p className="text-sm">暂无复检照片</p>
                </div>
              )}
              {alert.recheckResult && (
                <div className={cn(
                  'absolute top-3 left-3 px-2 py-1 rounded-md backdrop-blur-sm text-xs text-white border',
                  recheckResultConfig[alert.recheckResult].bg
                )}>
                  效果评估: {recheckResultConfig[alert.recheckResult].label}
                </div>
              )}
            </div>
            <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/30">
              <p className="text-xs text-slate-500 mb-2">效果评估</p>
              <div className="flex gap-2">
                {(['effective', 'partial', 'ineffective'] as RecheckResult[]).map((r) => {
                  const active = alert.recheckResult === r;
                  const cfg = recheckResultConfig[r];
                  return (
                    <button
                      key={r}
                      className={cn(
                        'flex-1 py-2 rounded-lg text-sm font-medium border transition-all',
                        active
                          ? `${cfg.bg} ${cfg.color}`
                          : 'bg-slate-800/40 text-slate-500 border-slate-700/30 hover:border-slate-600'
                      )}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
