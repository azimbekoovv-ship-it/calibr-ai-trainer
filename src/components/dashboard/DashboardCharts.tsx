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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";

const PROGRESS_DATA = [
  { date: "02 дек", all: 62, sales: 60, interview: 64 },
  { date: "04 дек", all: 66, sales: 65, interview: 67 },
  { date: "06 дек", all: 70, sales: 72, interview: 68 },
  { date: "08 дек", all: 68, sales: 69, interview: 67 },
  { date: "10 дек", all: 74, sales: 76, interview: 72 },
  { date: "12 дек", all: 77, sales: 79, interview: 74 },
  { date: "14 дек", all: 82, sales: 84, interview: 79 },
];

const RADAR_DATA = [
  { skill: "Методики", score: 84 },
  { skill: "Возражения", score: 71 },
  { skill: "Аргументация", score: 82 },
  { skill: "Кейсы", score: 74 },
  { skill: "Поиск ошибок", score: 66 },
  { skill: "Структура", score: 86 },
];

export function DashboardCharts() {
  const [series, setSeries] = useState<"all" | "sales" | "interview">("all");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle>Динамика среднего балла</CardTitle>
            <CardDescription>Объективная оценка ответов по 100-балльной шкале за 14 дней</CardDescription>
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
          <div className="h-[248px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={PROGRESS_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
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
                  domain={[40, 100]}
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
                  stroke="var(--accent)"
                  strokeWidth={2}
                  fill="url(#calibrScoreFill)"
                  dot={{ r: 3.5, fill: "var(--bg-surface)", stroke: "var(--accent)", strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: "var(--accent)" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
          <div className="h-[248px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={RADAR_DATA}>
                <PolarGrid stroke="var(--border-hairline)" />
                <PolarAngleAxis
                  dataKey="skill"
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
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
        </CardContent>
      </Card>
    </div>
  );
}
