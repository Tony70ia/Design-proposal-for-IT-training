import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface CompetencyRadarProps {
  competencies: Array<{
    name: string;
    target: number;
    current: number;
  }>;
}

export function CompetencyRadar({ competencies }: CompetencyRadarProps) {
  const data = competencies.map(comp => ({
    subject: comp.name,
    Meta: comp.target,
    Actual: comp.current,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Radar de Competencias</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <RadarChart data={data}>
            <PolarGrid stroke="#374151" />
            <PolarAngleAxis 
              dataKey="subject" 
              tick={{ fill: '#9ca3af', fontSize: 12 }}
            />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#9ca3af' }} />
            <Radar 
              name="Meta" 
              dataKey="Meta" 
              stroke="#3b82f6" 
              fill="#3b82f6" 
              fillOpacity={0.3} 
            />
            <Radar 
              name="Actual" 
              dataKey="Actual" 
              stroke="#10b981" 
              fill="#10b981" 
              fillOpacity={0.5} 
            />
            <Legend />
          </RadarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
