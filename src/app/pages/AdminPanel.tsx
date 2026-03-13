import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { 
  areaAPI, 
  phaseAPI, 
  levelAPI, 
  competencyAPI, 
  missionAPI, 
  kpiAPI,
  authAPI
} from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Edit, 
  Save,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_AREAS = [
  { id: 'desarrollo', name: 'Desarrollo' },
  { id: 'telematica', name: 'Telemática' },
  { id: 'infraestructura', name: 'Infraestructura' },
  { id: 'ciberseguridad', name: 'Ciberseguridad' },
  { id: 'operaciones', name: 'Operaciones' },
  { id: 'proyectos', name: 'Proyectos' },
  { id: 'gobierno-ti', name: 'Gobierno de TI' },
];

export function AdminPanel() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedArea, setSelectedArea] = useState<string>('desarrollo');
  const [areas, setAreas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Area form
  const [areaForm, setAreaForm] = useState({ title: '', message: '' });
  
  // Phases
  const [phases, setPhases] = useState<any[]>([]);
  const [phaseForm, setPhaseForm] = useState({ name: '', description: '', order: 1 });
  const [showPhaseDialog, setShowPhaseDialog] = useState(false);

  // Levels
  const [levels, setLevels] = useState({ practitioner: 0, specialist: 0, architect: 0 });

  // Competencies
  const [competencies, setCompetencies] = useState<any[]>([]);
  const [newCompetency, setNewCompetency] = useState({ name: '', target: 100 });

  // Missions
  const [missions, setMissions] = useState<any[]>([]);
  const [missionForm, setMissionForm] = useState({ month: '', title: '', description: '', points: 0 });
  const [showMissionDialog, setShowMissionDialog] = useState(false);

  // KPIs
  const [kpis, setKpis] = useState<any[]>([]);
  const [newKPI, setNewKPI] = useState({ name: '', value: 0, target: 100 });

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    initializeDefaultAreas();
  }, [user, navigate]);

  useEffect(() => {
    if (selectedArea) {
      loadAreaData();
    }
  }, [selectedArea]);

  const initializeDefaultAreas = async () => {
    try {
      // Initialize admins
      await authAPI.initAdmins();
      
      const { areas: existingAreas } = await areaAPI.getAll();
      
      // Create default areas if they don't exist
      for (const defaultArea of DEFAULT_AREAS) {
        const exists = existingAreas.find((a: any) => a.id === defaultArea.id);
        if (!exists) {
          await areaAPI.create({
            name: defaultArea.name,
            title: `Área de ${defaultArea.name}`,
            message: `Bienvenido al área de ${defaultArea.name}. Comienza tu viaje de capacitación.`,
          });
        }
      }

      const { areas: updatedAreas } = await areaAPI.getAll();
      setAreas(updatedAreas);
    } catch (error) {
      console.error('Error initializing areas:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAreaData = async () => {
    try {
      const [
        areaData,
        phasesData,
        levelsData,
        competenciesData,
        missionsData,
        kpisData,
      ] = await Promise.all([
        areaAPI.getOne(selectedArea),
        phaseAPI.getAll(selectedArea),
        levelAPI.get(selectedArea),
        competencyAPI.getAll(selectedArea),
        missionAPI.getAll(selectedArea),
        kpiAPI.getAll(selectedArea),
      ]);

      if (areaData.area) {
        setAreaForm({ title: areaData.area.title || '', message: areaData.area.message || '' });
      }
      setPhases(phasesData.phases || []);
      setLevels(levelsData.levels || { practitioner: 0, specialist: 0, architect: 0 });
      setCompetencies(competenciesData.competencies || []);
      setMissions(missionsData.missions || []);
      setKpis(kpisData.kpis || []);
    } catch (error) {
      console.error('Error loading area data:', error);
    }
  };

  const handleSaveAreaInfo = async () => {
    try {
      await areaAPI.update(selectedArea, areaForm);
      toast.success('Información del área actualizada');
    } catch (error) {
      console.error('Error updating area:', error);
      toast.error('Error al actualizar área');
    }
  };

  const handleAddPhase = async () => {
    try {
      await phaseAPI.create(selectedArea, phaseForm);
      toast.success('Fase agregada');
      setShowPhaseDialog(false);
      setPhaseForm({ name: '', description: '', order: phases.length + 1 });
      loadAreaData();
    } catch (error) {
      console.error('Error adding phase:', error);
      toast.error('Error al agregar fase');
    }
  };

  const handleDeletePhase = async (phaseId: string) => {
    try {
      await phaseAPI.delete(phaseId);
      toast.success('Fase eliminada');
      loadAreaData();
    } catch (error) {
      console.error('Error deleting phase:', error);
      toast.error('Error al eliminar fase');
    }
  };

  const handleSaveLevels = async () => {
    try {
      await levelAPI.update(selectedArea, levels);
      toast.success('Niveles actualizados');
    } catch (error) {
      console.error('Error updating levels:', error);
      toast.error('Error al actualizar niveles');
    }
  };

  const handleAddCompetency = () => {
    if (newCompetency.name) {
      setCompetencies([...competencies, newCompetency]);
      setNewCompetency({ name: '', target: 100 });
    }
  };

  const handleRemoveCompetency = (index: number) => {
    setCompetencies(competencies.filter((_, i) => i !== index));
  };

  const handleSaveCompetencies = async () => {
    try {
      await competencyAPI.update(selectedArea, competencies);
      toast.success('Competencias actualizadas');
      loadAreaData();
    } catch (error) {
      console.error('Error updating competencies:', error);
      toast.error('Error al actualizar competencias');
    }
  };

  const handleAddMission = async () => {
    try {
      await missionAPI.create(selectedArea, missionForm);
      toast.success('Misión agregada');
      setShowMissionDialog(false);
      setMissionForm({ month: '', title: '', description: '', points: 0 });
      loadAreaData();
    } catch (error) {
      console.error('Error adding mission:', error);
      toast.error('Error al agregar misión');
    }
  };

  const handleDeleteMission = async (missionId: string) => {
    try {
      await missionAPI.delete(missionId);
      toast.success('Misión eliminada');
      loadAreaData();
    } catch (error) {
      console.error('Error deleting mission:', error);
      toast.error('Error al eliminar misión');
    }
  };

  const handleAddKPI = () => {
    if (newKPI.name) {
      setKpis([...kpis, newKPI]);
      setNewKPI({ name: '', value: 0, target: 100 });
    }
  };

  const handleRemoveKPI = (index: number) => {
    setKpis(kpis.filter((_, i) => i !== index));
  };

  const handleSaveKPIs = async () => {
    try {
      await kpiAPI.update(selectedArea, kpis);
      toast.success('KPIs actualizados');
      loadAreaData();
    } catch (error) {
      console.error('Error updating KPIs:', error);
      toast.error('Error al actualizar KPIs');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Panel de Administración</h1>
              <p className="text-sm text-gray-600">Gestiona áreas, fases, misiones y más</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Area Selector */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Seleccionar Área</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {DEFAULT_AREAS.map(area => (
                <Button
                  key={area.id}
                  variant={selectedArea === area.id ? "default" : "outline"}
                  onClick={() => setSelectedArea(area.id)}
                >
                  {area.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="info" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="info">Info</TabsTrigger>
            <TabsTrigger value="phases">Fases</TabsTrigger>
            <TabsTrigger value="levels">Niveles</TabsTrigger>
            <TabsTrigger value="competencies">Competencias</TabsTrigger>
            <TabsTrigger value="missions">Misiones</TabsTrigger>
            <TabsTrigger value="kpis">KPIs</TabsTrigger>
          </TabsList>

          {/* Info Tab */}
          <TabsContent value="info">
            <Card>
              <CardHeader>
                <CardTitle>Información del Área</CardTitle>
                <CardDescription>Configura el título y mensaje de bienvenida</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Título</Label>
                  <Input
                    id="title"
                    value={areaForm.title}
                    onChange={(e) => setAreaForm({ ...areaForm, title: e.target.value })}
                    placeholder="Título del área"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Mensaje de Bienvenida</Label>
                  <Textarea
                    id="message"
                    value={areaForm.message}
                    onChange={(e) => setAreaForm({ ...areaForm, message: e.target.value })}
                    placeholder="Mensaje de bienvenida para los participantes"
                    rows={4}
                  />
                </div>
                <Button onClick={handleSaveAreaInfo}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Información
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Phases Tab */}
          <TabsContent value="phases">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Fases Estratégicas</CardTitle>
                    <CardDescription>Gestiona las fases de capacitación</CardDescription>
                  </div>
                  <Dialog open={showPhaseDialog} onOpenChange={setShowPhaseDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Agregar Fase
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Nueva Fase</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Nombre</Label>
                          <Input
                            value={phaseForm.name}
                            onChange={(e) => setPhaseForm({ ...phaseForm, name: e.target.value })}
                            placeholder="Nombre de la fase"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Descripción</Label>
                          <Textarea
                            value={phaseForm.description}
                            onChange={(e) => setPhaseForm({ ...phaseForm, description: e.target.value })}
                            placeholder="Descripción de la fase"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Orden</Label>
                          <Input
                            type="number"
                            value={phaseForm.order}
                            onChange={(e) => setPhaseForm({ ...phaseForm, order: parseInt(e.target.value) })}
                          />
                        </div>
                        <Button onClick={handleAddPhase} className="w-full">
                          Agregar
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {phases.sort((a, b) => a.order - b.order).map(phase => (
                    <div key={phase.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{phase.order}. {phase.name}</h4>
                        <p className="text-sm text-gray-600">{phase.description}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeletePhase(phase.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {phases.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No hay fases configuradas</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Levels Tab */}
          <TabsContent value="levels">
            <Card>
              <CardHeader>
                <CardTitle>Niveles de Progresión</CardTitle>
                <CardDescription>Define los puntos requeridos para cada nivel</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>🥉 Practicante (puntos requeridos)</Label>
                  <Input
                    type="number"
                    value={levels.practitioner}
                    onChange={(e) => setLevels({ ...levels, practitioner: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>🥈 Especialista (puntos requeridos)</Label>
                  <Input
                    type="number"
                    value={levels.specialist}
                    onChange={(e) => setLevels({ ...levels, specialist: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>🥇 Arquitecto (puntos requeridos)</Label>
                  <Input
                    type="number"
                    value={levels.architect}
                    onChange={(e) => setLevels({ ...levels, architect: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <Button onClick={handleSaveLevels}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Niveles
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Competencies Tab */}
          <TabsContent value="competencies">
            <Card>
              <CardHeader>
                <CardTitle>Competencias</CardTitle>
                <CardDescription>Define las competencias y metas para el radar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {competencies.map((comp, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input value={comp.name} readOnly className="flex-1" />
                      <Input type="number" value={comp.target} readOnly className="w-24" />
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRemoveCompetency(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Nombre de competencia"
                    value={newCompetency.name}
                    onChange={(e) => setNewCompetency({ ...newCompetency, name: e.target.value })}
                  />
                  <Input
                    type="number"
                    placeholder="Meta %"
                    className="w-24"
                    value={newCompetency.target}
                    onChange={(e) => setNewCompetency({ ...newCompetency, target: parseInt(e.target.value) || 0 })}
                  />
                  <Button onClick={handleAddCompetency}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <Button onClick={handleSaveCompetencies}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Competencias
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Missions Tab */}
          <TabsContent value="missions">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Misiones</CardTitle>
                    <CardDescription>Gestiona las misiones por mes</CardDescription>
                  </div>
                  <Dialog open={showMissionDialog} onOpenChange={setShowMissionDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Agregar Misión
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Nueva Misión</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Mes</Label>
                          <Input
                            value={missionForm.month}
                            onChange={(e) => setMissionForm({ ...missionForm, month: e.target.value })}
                            placeholder="Ej: 1, 2, 3..."
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Título</Label>
                          <Input
                            value={missionForm.title}
                            onChange={(e) => setMissionForm({ ...missionForm, title: e.target.value })}
                            placeholder="Título de la misión"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Descripción</Label>
                          <Textarea
                            value={missionForm.description}
                            onChange={(e) => setMissionForm({ ...missionForm, description: e.target.value })}
                            placeholder="Descripción de la misión"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Puntos</Label>
                          <Input
                            type="number"
                            value={missionForm.points}
                            onChange={(e) => setMissionForm({ ...missionForm, points: parseInt(e.target.value) || 0 })}
                          />
                        </div>
                        <Button onClick={handleAddMission} className="w-full">
                          Agregar
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {missions.map(mission => (
                    <div key={mission.id} className="flex items-start justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{mission.title}</h4>
                        <p className="text-sm text-gray-600">Mes {mission.month} • {mission.points} puntos</p>
                      </div>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteMission(mission.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {missions.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No hay misiones configuradas</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* KPIs Tab */}
          <TabsContent value="kpis">
            <Card>
              <CardHeader>
                <CardTitle>KPIs - Indicadores de Éxito</CardTitle>
                <CardDescription>Define los indicadores clave de desempeño</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {kpis.map((kpi, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input value={kpi.name} readOnly className="flex-1" />
                      <Input type="number" value={kpi.value} readOnly className="w-24" placeholder="Actual" />
                      <Input type="number" value={kpi.target} readOnly className="w-24" placeholder="Meta" />
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRemoveKPI(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Nombre del KPI"
                    value={newKPI.name}
                    onChange={(e) => setNewKPI({ ...newKPI, name: e.target.value })}
                  />
                  <Input
                    type="number"
                    placeholder="Actual"
                    className="w-24"
                    value={newKPI.value}
                    onChange={(e) => setNewKPI({ ...newKPI, value: parseInt(e.target.value) || 0 })}
                  />
                  <Input
                    type="number"
                    placeholder="Meta"
                    className="w-24"
                    value={newKPI.target}
                    onChange={(e) => setNewKPI({ ...newKPI, target: parseInt(e.target.value) || 0 })}
                  />
                  <Button onClick={handleAddKPI}>
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <Button onClick={handleSaveKPIs}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar KPIs
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
