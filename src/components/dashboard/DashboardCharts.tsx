"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";

export interface ProgressPoint {
  date: string;
  all: number | null;
  sales: number | null;
  interview: number | null;
}

export interface RadarPoint {
  skill: string;
  score: number;
}

export function DashboardCharts({
  progressSeries,
  radarSeries,
}: {
  progressSeries: ProgressPoint[];
  radarSeries: RadarPoint[];
}) {
  const [series, setSeries] = useState<"all" | "sales" | "interview">("all");
  const hasProgress = progressSeries.some((p) => p[series] !== null);
  const hasRadar = radarSeries.some((r) => r.score > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle>Динамика среднего балла</CardTitle>
            <CardDescription>Реальная история ваших оценок по 100-балльной шкале</CardDescription>
          </div>
          <Tabs
            value={series}
            onChange={setSeries}
            options={[
              { value: "all", label: "Все" },
              { value: "sales", label: "Продажи" },
              { value: "interview", label: "Интервью" },
            ]}
          />
        </CardHeader>
        <CardContent>
          {!hasProgress ? (
            <div className="flex h-[248px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 text-center px-4">
              <BarChart3 className="h-6 w-6 text-[var(--text-tertiary)] mb-2" />
              <div className="text-xs font-medium text-[var(--text-primary)]">График заполнится после первой тренировки</div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)] max-w-xs">
                Завершите сессию в тренажёре продаж или собеседований, чтобы увидеть динамику роста.
              </p>
            </div>
          ) : (
            <div className="h-[248px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="calibrScoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "var(--text-tertiary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "var(--text-tertiary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                      borderRadius: "10px",
                      fontSize: "12px",
                      color: "var(--text-primary)",
                      boxShadow: "var(--shadow-elevated)",
                    }}
                    formatter={(value) => [`${value} / 100`, "Средний балл"]}
                  />
                  <Area
                    type="monotone"
                    dataKey={series}
                    connectNulls
                    stroke="var(--accent)"
                    strokeWidth={2}
                    fill="url(#calibrScoreFill)"
                    dot={{ r: 3.5, fill: "var(--bg-surface)", stroke: "var(--accent)", strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: "var(--accent)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Профиль компетенций</CardTitle>
            <CardDescription>Сильные и слабые оси навыков</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {!hasRadar ? (
            <div className="flex h-[248px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 text-center px-4">
              <div className="text-xs font-medium text-[var(--text-primary)]">Нет данных для радара</div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Пройдите тренировки разных форматов, чтобы увидеть баланс компетенций.
              </p>
            </div>
          ) : (
            <div className="h-[248px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarSeries}>
                  <PolarGrid stroke="var(--border-hairline)" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Уровень"
                    dataKey="score"
                    stroke="var(--accent)"
                    fill="var(--accent)"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                      borderRadius: "10px",
                      fontSize: "12px",
                      color: "var(--text-primary)",
                    }}
                    formatter={(value) => [`${value} / 100`, "Оценка"]}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
