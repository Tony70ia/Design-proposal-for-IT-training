import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { 
  areaAPI, 
  phaseAPI, 
  levelAPI, 
  competencyAPI, 
  missionAPI, 
  kpiAPI,
  progressAPI 
} from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { CompetencyRadar } from '../components/CompetencyRadar';
import { 
  ArrowLeft, 
  Trophy, 
  Target, 
  Calendar, 
  TrendingUp,
  CheckCircle2,
  Clock,
  Award,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

export function AreaPage() {
  const { areaId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [area, setArea] = useState<any>(null);
  const [phases, setPhases] = useState<any[]>([]);
  const [levels, setLevels] = useState<any>({ practitioner: 0, specialist: 0, architect: 0 });
  const [competencies, setCompetencies] = useState<any[]>([]);
  const [missions, setMissions] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>({ points: 0, missionsCompleted: 0 });
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);

  // Submission form state
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submissionForm, setSubmissionForm] = useState({
    missionId: '',
    points: 0,
    description: '',
  });

  useEffect(() => {
    if (areaId) {
      loadAreaData();
    }
  }, [areaId]);

  const loadAreaData = async () => {
    try {
      const [
        areaData,
        phasesData,
        levelsData,
        competenciesData,
        missionsData,
        kpisData,
        enrollmentData,
        progressData,
      ] = await Promise.all([
        areaAPI.getOne(areaId!),
        phaseAPI.getAll(areaId!),
        levelAPI.get(areaId!),
        competencyAPI.getProgress(areaId!),
        missionAPI.getAll(areaId!),
        kpiAPI.getAll(areaId!),
        areaAPI.checkEnrollment(areaId!),
        areaAPI.getProgress(areaId!),
      ]);

      setArea(areaData.area);
      setPhases(phasesData.phases || []);
      setLevels(levelsData.levels || { practitioner: 0, specialist: 0, architect: 0 });
      setCompetencies(competenciesData.competencies || []);
      setMissions(missionsData.missions || []);
      setKpis(kpisData.kpis || []);
      setEnrolled(enrollmentData.enrolled);
      setProgress(progressData.progress || { points: 0, missionsCompleted: 0 });
    } catch (error) {
      console.error('Error loading area data:', error);
      toast.error('Error al cargar datos del área');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    try {
      await areaAPI.enroll(areaId!);
      setEnrolled(true);
      toast.success('¡Te has inscrito exitosamente!');
      loadAreaData();
    } catch (error) {
      console.error('Error enrolling:', error);
      toast.error('Error al inscribirse');
    }
  };

  const handleSubmitProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await progressAPI.submit({
        areaId: areaId!,
        missionId: submissionForm.missionId,
        points: submissionForm.points,
        description: submissionForm.description,
      });

      toast.success('Avance enviado. Esperando aprobación del líder.');
      setShowSubmitDialog(false);
      setSubmissionForm({ missionId: '', points: 0, description: '' });
    } catch (error) {
      console.error('Error submitting progress:', error);
      toast.error('Error al enviar avance');
    }
  };

  const getCurrentLevel = () => {
    const points = progress.points || 0;
    if (points >= levels.architect) return { name: 'Arquitecto', progress: 100 };
    if (points >= levels.specialist) {
      const progressToArchitect = ((points - levels.specialist) / (levels.architect - levels.specialist)) * 100;
      return { name: 'Especialista', progress: progressToArchitect };
    }
    if (points >= levels.practitioner) {
      const progressToSpecialist = ((points - levels.practitioner) / (levels.specialist - levels.practitioner)) * 100;
      return { name: 'Practicante', progress: progressToSpecialist };
    }
    const progressToPractitioner = levels.practitioner > 0 ? (points / levels.practitioner) * 100 : 0;
    return { name: 'Iniciando', progress: progressToPractitioner };
  };

  const currentLevel = getCurrentLevel();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Clock className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Cargando área...</p>
        </div>
      </div>
    );
  }

  if (!area) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Área no encontrada</p>
          <Button onClick={() => navigate('/')}>Volver al inicio</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{area.name}</h1>
              <p className="text-sm text-gray-600">{area.title}</p>
            </div>
            {user && (
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.name || user.email}</p>
                <Badge variant={enrolled ? "default" : "secondary"}>
                  {enrolled ? 'Inscrito' : 'No inscrito'}
                </Badge>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <Card className="mb-8 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <CardContent className="p-8">
            <h2 className="text-3xl font-bold mb-4">{area.title || `Bienvenido a ${area.name}`}</h2>
            <p className="text-lg mb-6 opacity-90">
              {area.message || 'Comienza tu viaje de aprendizaje y desarrollo profesional en esta área.'}
            </p>
            {!enrolled ? (
              <Button size="lg" variant="secondary" onClick={handleEnroll}>
                Inscribirse en esta Odisea
              </Button>
            ) : (
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">Nivel: {currentLevel.name}</span>
                    <span className="text-sm">{progress.points} puntos</span>
                  </div>
                  <Progress value={currentLevel.progress} className="h-3 bg-white/20" />
                </div>
                <Dialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
                  <DialogTrigger asChild>
                    <Button size="lg" variant="secondary">
                      <Upload className="w-4 h-4 mr-2" />
                      Reportar Avance
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reportar Avance de Misión</DialogTitle>
                      <DialogDescription>
                        Ingresa los detalles de tu progreso. Un líder revisará y aprobará tu avance.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmitProgress} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="mission">Misión</Label>
                        <Select
                          value={submissionForm.missionId}
                          onValueChange={(value) => {
                            const mission = missions.find(m => m.id === value);
                            setSubmissionForm({ 
                              ...submissionForm, 
                              missionId: value,
                              points: mission?.points || 0
                            });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona una misión" />
                          </SelectTrigger>
                          <SelectContent>
                            {missions.map(mission => (
                              <SelectItem key={mission.id} value={mission.id}>
                                {mission.title} ({mission.points} puntos)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="points">Puntos</Label>
                        <Input
                          id="points"
                          type="number"
                          value={submissionForm.points}
                          readOnly
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Descripción del Avance</Label>
                        <Textarea
                          id="description"
                          placeholder="Describe qué completaste y cómo..."
                          value={submissionForm.description}
                          onChange={(e) => setSubmissionForm({ ...submissionForm, description: e.target.value })}
                          required
                          rows={4}
                        />
                      </div>
                      <Button type="submit" className="w-full">
                        Enviar para Aprobación
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </CardContent>
        </Card>

        {enrolled ? (
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview">Visión General</TabsTrigger>
              <TabsTrigger value="phases">Fases</TabsTrigger>
              <TabsTrigger value="missions">Misiones</TabsTrigger>
              <TabsTrigger value="competencies">Competencias</TabsTrigger>
              <TabsTrigger value="kpis">KPIs</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-yellow-500" />
                      Puntos Acumulados
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-blue-600">{progress.points}</p>
                    <p className="text-sm text-gray-600 mt-2">Nivel: {currentLevel.name}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      Misiones Completadas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-4xl font-bold text-green-600">{progress.missionsCompleted}</p>
                    <p className="text-sm text-gray-600 mt-2">de {missions.length} disponibles</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-purple-500" />
                      Progreso al Siguiente Nivel
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Progress value={currentLevel.progress} className="h-2 mb-2" />
                    <p className="text-sm text-gray-600">{Math.round(currentLevel.progress)}% completado</p>
                  </CardContent>
                </Card>
              </div>

              {/* Levels Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Niveles de Progresión</CardTitle>
                  <CardDescription>Puntos requeridos para alcanzar cada nivel</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-amber-50 rounded-lg">
                      <div>
                        <h4 className="font-semibold text-amber-900">🥉 Practicante</h4>
                        <p className="text-sm text-amber-700">Nivel inicial</p>
                      </div>
                      <Badge variant="outline" className="text-amber-700 border-amber-700">
                        {levels.practitioner} puntos
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-100 rounded-lg">
                      <div>
                        <h4 className="font-semibold text-gray-900">🥈 Especialista</h4>
                        <p className="text-sm text-gray-700">Nivel intermedio</p>
                      </div>
                      <Badge variant="outline" className="text-gray-700 border-gray-700">
                        {levels.specialist} puntos
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                      <div>
                        <h4 className="font-semibold text-yellow-900">🥇 Arquitecto</h4>
                        <p className="text-sm text-yellow-700">Nivel experto</p>
                      </div>
                      <Badge variant="outline" className="text-yellow-700 border-yellow-700">
                        {levels.architect} puntos
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Phases Tab */}
            <TabsContent value="phases" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Fases Estratégicas</CardTitle>
                  <CardDescription>Plan estructurado de capacitación por fases</CardDescription>
                </CardHeader>
                <CardContent>
                  {phases.length > 0 ? (
                    <div className="space-y-4">
                      {phases.sort((a, b) => a.order - b.order).map((phase, index) => (
                        <div key={phase.id} className="flex gap-4 p-4 border rounded-lg">
                          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-1">{phase.name}</h3>
                            <p className="text-sm text-gray-600">{phase.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">
                      No hay fases configuradas para esta área
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Missions Tab */}
            <TabsContent value="missions" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Hoja de Ruta de Misiones
                  </CardTitle>
                  <CardDescription>Misiones programadas por mes</CardDescription>
                </CardHeader>
                <CardContent>
                  {missions.length > 0 ? (
                    <div className="space-y-4">
                      {missions.map(mission => (
                        <div key={mission.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="font-semibold text-lg">{mission.title}</h3>
                              <p className="text-sm text-gray-600">Mes {mission.month}</p>
                            </div>
                            <Badge className="bg-blue-600">
                              {mission.points} puntos
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-700">{mission.description}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">
                      No hay misiones configuradas para esta área
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Competencies Tab */}
            <TabsContent value="competencies" className="space-y-6">
              {competencies.length > 0 ? (
                <CompetencyRadar competencies={competencies} />
              ) : (
                <Card>
                  <CardContent className="py-12">
                    <p className="text-center text-gray-500">
                      No hay competencias configuradas para esta área
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* KPIs Tab */}
            <TabsContent value="kpis" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Medición de Éxito
                  </CardTitle>
                  <CardDescription>Indicadores clave de desempeño del área</CardDescription>
                </CardHeader>
                <CardContent>
                  {kpis.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {kpis.map(kpi => (
                        <div key={kpi.name} className="border rounded-lg p-4">
                          <h4 className="font-semibold mb-2">{kpi.name}</h4>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-gray-600">Actual: {kpi.value}</span>
                            <span className="text-sm text-gray-600">Meta: {kpi.target}</span>
                          </div>
                          <Progress 
                            value={kpi.target > 0 ? (kpi.value / kpi.target) * 100 : 0} 
                            className="h-2"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8">
                      No hay KPIs configurados para esta área
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <Target className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold mb-2">Inscríbete para acceder al contenido</h3>
              <p className="text-gray-600 mb-6">
                Comienza tu viaje de aprendizaje inscribiéndote en esta área
              </p>
              <Button size="lg" onClick={handleEnroll}>
                Inscribirse Ahora
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
