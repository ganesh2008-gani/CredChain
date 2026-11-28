import { useState } from 'react';
import { Award, Bell, CheckCheck, Info, ShieldCheck } from 'lucide-react';

const TYPE_ICON = {
  credential: Award,
  verification: ShieldCheck,
  system: Info,
};

export default function NotificationsTab({
  notifications,
  onMarkAsRead,
  onMarkAllRead,
}) {
  const [filter, setFilter] = useState('all');

  const visible =
    filter === 'unread'
      ? notifications.filter((n) => !n.read)
      : notifications;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-950">
              Notifications (Demo Alerts)
            </h2>
            <p className="text-xs text-slate-500">
              {unreadCount} unread alert{unreadCount === 1 ? '' : 's'} in your student session
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {['all', 'unread'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilter(mode)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === mode
                    ? 'bg-[#070E24] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            No notifications in this view.
          </div>
        ) : (
          visible.map((item) => {
            const Icon = TYPE_ICON[item.type] || Info;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 transition sm:flex-row sm:items-center ${
                  item.read
                    ? 'border-slate-200 bg-white'
                    : 'border-blue-200 bg-blue-50/40 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.read
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-950">
                        {item.title}
                      </h3>
                      {!item.read && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.message}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                      {item.timestamp} · Demo Notification
                    </p>
                  </div>
                </div>

                {!item.read && (
                  <button
                    type="button"
                    onClick={() => onMarkAsRead(item.id)}
                    className="shrink-0 cursor-pointer self-start rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 sm:self-center"
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
