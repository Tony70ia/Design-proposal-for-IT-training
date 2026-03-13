import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { areaAPI } from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { GlobalDashboard } from '../components/GlobalDashboard';
import { 
  Rocket, 
  Code, 
  Network, 
  Server, 
  Shield, 
  Cog, 
  FolderKanban, 
  Building2,
  LogOut,
  UserCog,
  Users
} from 'lucide-react';

const DEFAULT_AREAS = [
  { id: 'desarrollo', name: 'Desarrollo', icon: Code, color: 'bg-blue-500' },
  { id: 'telematica', name: 'Telemática', icon: Network, color: 'bg-green-500' },
  { id: 'infraestructura', name: 'Infraestructura', icon: Server, color: 'bg-purple-500' },
  { id: 'ciberseguridad', name: 'Ciberseguridad', icon: Shield, color: 'bg-red-500' },
  { id: 'operaciones', name: 'Operaciones', icon: Cog, color: 'bg-yellow-500' },
  { id: 'proyectos', name: 'Proyectos', icon: FolderKanban, color: 'bg-pink-500' },
  { id: 'gobierno-ti', name: 'Gobierno de TI', icon: Building2, color: 'bg-indigo-500' },
];

export function Home() {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const [areas, setAreas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      loadAreas();
    }
  }, [user]);

  const loadAreas = async () => {
    try {
      const { areas: fetchedAreas } = await areaAPI.getAll();
      setAreas(fetchedAreas || []);
    } catch (error) {
      console.error('Error loading areas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const getAreaIcon = (areaId: string) => {
    const defaultArea = DEFAULT_AREAS.find(a => a.id === areaId);
    return defaultArea ? defaultArea.icon : Code;
  };

  const getAreaColor = (areaId: string) => {
    const defaultArea = DEFAULT_AREAS.find(a => a.id === areaId);
    return defaultArea ? defaultArea.color : 'bg-gray-500';
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Rocket className="w-12 h-12 animate-bounce mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">IT Modernization Odyssey</h1>
                <p className="text-sm text-gray-600">Plataforma de Capacitaciones de TI</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.name || user.email}</p>
                <p className="text-xs text-gray-500 capitalize">{user.role}</p>
              </div>
              {user.role === 'admin' && (
                <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
                  <UserCog className="w-4 h-4 mr-2" />
                  Admin
                </Button>
              )}
              {(user.role === 'leader' || user.role === 'admin') && (
                <Button variant="outline" size="sm" onClick={() => navigate('/leader')}>
                  <Users className="w-4 h-4 mr-2" />
                  Líder
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="w-4 h-4 mr-2" />
                Salir
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Bienvenido a la Odisea de Modernización
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Selecciona el área de tu interés para comenzar tu viaje de capacitación y desarrollo profesional
          </p>
        </div>

        {/* Areas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
          {DEFAULT_AREAS.map((defaultArea) => {
            const area = areas.find(a => a.id === defaultArea.id);
            const Icon = defaultArea.icon;
            
            return (
              <Card 
                key={defaultArea.id}
                className="hover:shadow-lg transition-all duration-300 cursor-pointer group"
                onClick={() => navigate(`/area/${defaultArea.id}`)}
              >
                <CardHeader>
                  <div className={`w-12 h-12 ${defaultArea.color} rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle>{defaultArea.name}</CardTitle>
                  <CardDescription>
                    {area ? area.title : `Área de ${defaultArea.name}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    Explorar Área
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Global Dashboard */}
        <GlobalDashboard />
      </main>
    </div>
  );
}
