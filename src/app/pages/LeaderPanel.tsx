import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { progressAPI } from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

export function LeaderPanel() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || (user.role !== 'leader' && user.role !== 'admin')) {
      navigate('/');
      return;
    }
    loadSubmissions();
  }, [user, navigate]);

  const loadSubmissions = async () => {
    try {
      const { submissions: data } = await progressAPI.getPending();
      setSubmissions(data || []);
    } catch (error) {
      console.error('Error loading submissions:', error);
      toast.error('Error al cargar envíos');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (submissionId: string, status: 'approved' | 'rejected') => {
    try {
      await progressAPI.review(submissionId, status);
      toast.success(status === 'approved' ? 'Avance aprobado' : 'Avance rechazado');
      loadSubmissions();
    } catch (error) {
      console.error('Error reviewing submission:', error);
      toast.error('Error al revisar avance');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Clock className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Cargando...</p>
        </div>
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
              <h1 className="text-2xl font-bold text-gray-900">Panel de Líder</h1>
              <p className="text-sm text-gray-600">Revisa y aprueba avances de participantes</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Envíos Pendientes de Aprobación</CardTitle>
            <CardDescription>
              Revisa los avances reportados por los participantes
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submissions.length > 0 ? (
              <div className="space-y-4">
                {submissions.map(submission => (
                  <div key={submission.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold">Misión: {submission.missionId}</h3>
                        <p className="text-sm text-gray-600">Área: {submission.areaId}</p>
                        <p className="text-sm text-gray-600">
                          Enviado: {new Date(submission.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge className="bg-yellow-500">
                        {submission.points} puntos
                      </Badge>
                    </div>
                    <div className="mb-4">
                      <h4 className="text-sm font-medium mb-1">Descripción:</h4>
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                        {submission.description}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleReview(submission.id, 'approved')}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Aprobar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReview(submission.id, 'rejected')}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Rechazar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
                <p className="text-gray-600">No hay envíos pendientes de revisión</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
