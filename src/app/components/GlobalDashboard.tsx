import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Trophy, Users, Target, TrendingUp, Award } from 'lucide-react';
import { dashboardAPI } from '../lib/api';

export function GlobalDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await dashboardAPI.getStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Cargando estadísticas...</div>;
  }

  if (!stats) {
    return <div className="text-center py-8">No hay datos disponibles</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Tablero Global</h2>

      {/* Area Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.areaStats?.map((area: any) => (
          <Card key={area.areaId}>
            <CardHeader>
              <CardTitle className="text-lg">{area.areaName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-sm text-gray-600">Participantes</span>
                </div>
                <span className="font-bold">{area.activeParticipants}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm text-gray-600">Puntos</span>
                </div>
                <span className="font-bold">{area.totalPoints}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-gray-600">Misiones</span>
                </div>
                <span className="font-bold">{area.totalMissions}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-purple-500" />
                  <span className="text-sm text-gray-600">Completación</span>
                </div>
                <Badge variant={area.completionRate > 70 ? "default" : "secondary"}>
                  {area.completionRate}%
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Hall of Fame - Top 10 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            Hall of Fame - Top 10 Participantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {stats.topParticipants?.map((participant: any, index: number) => (
              <div
                key={participant.userId}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    index === 0 ? 'bg-yellow-500 text-white' :
                    index === 1 ? 'bg-gray-400 text-white' :
                    index === 2 ? 'bg-orange-600 text-white' :
                    'bg-gray-200 text-gray-700'
                  }`}>
                    {index + 1}
                  </div>
                  <span className="font-medium">{participant.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Puntos</div>
                    <div className="font-bold text-blue-600">{participant.points}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">Misiones</div>
                    <div className="font-bold text-green-600">{participant.missions}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {(!stats.topParticipants || stats.topParticipants.length === 0) && (
            <div className="text-center text-gray-500 py-8">
              No hay participantes registrados aún
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <div className="text-2xl font-bold">{stats.totalParticipants}</div>
              <div className="text-sm text-gray-600">Participantes Activos</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Trophy className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
              <div className="text-2xl font-bold">
                {stats.areaStats?.reduce((sum: number, a: any) => sum + a.totalPoints, 0) || 0}
              </div>
              <div className="text-sm text-gray-600">Puntos Acumulados</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Target className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <div className="text-2xl font-bold">
                {stats.areaStats?.reduce((sum: number, a: any) => sum + a.totalMissions, 0) || 0}
              </div>
              <div className="text-sm text-gray-600">Misiones Completadas</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
