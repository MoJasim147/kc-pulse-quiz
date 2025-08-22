import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, BookOpen, Users, Play, Settings, ArrowLeft, Trash2 } from 'lucide-react';

interface Room {
  id: string;
  name: string;
  code: string;
  status: string;
  created_at: string;
  participant_count?: number;
}

interface Question {
  id: string;
  title: string;
  folder: string;
  points: number;
  created_at: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  useEffect(() => {
    fetchData();
  }, [user.id]);

  const fetchData = async () => {
    try {
      // Fetch rooms
      const { data: roomsData, error: roomsError } = await supabase
        .from('rooms')
        .select(`
          *,
          participants(count)
        `)
        .eq('admin_id', user.id)
        .order('created_at', { ascending: false });

      if (roomsError) throw roomsError;

      // Add participant count to rooms
      const roomsWithCount = roomsData?.map(room => ({
        ...room,
        participant_count: room.participants?.[0]?.count || 0
      })) || [];

      setRooms(roomsWithCount);

      // Fetch questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('id, title, folder, points, created_at')
        .eq('admin_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (questionsError) throw questionsError;
      setQuestions(questionsData || []);

    } catch (error: any) {
      toast({
        title: "Error loading data",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const createQuickRoom = async () => {
    try {
      const roomCode = generateRoomCode();
      const { data, error } = await supabase
        .from('rooms')
        .insert({
          name: `Quick Room ${new Date().toLocaleTimeString()}`,
          code: roomCode,
          admin_id: user.id
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Room created!",
        description: `Room code: ${roomCode}`,
      });

      fetchData(); // Refresh data
    } catch (error: any) {
      toast({
        title: "Failed to create room",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteRoom = async (roomId: string) => {
    if (!confirm('Are you sure you want to delete this room? This action cannot be undone.')) return;

    try {
      const { error } = await supabase
        .from('rooms')
        .delete()
        .eq('id', roomId);

      if (error) throw error;

      toast({
        title: "Room deleted",
        description: "The room has been removed successfully.",
      });

      fetchData(); // Refresh data
    } catch (error: any) {
      toast({
        title: "Failed to delete room",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-game-primary/10 via-background to-game-secondary/10 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-game-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-primary/10 via-background to-game-secondary/10">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Manage your quiz games</p>
            </div>
          </div>
          <Button onClick={createQuickRoom}>
            <Plus className="w-4 h-4 mr-2" />
            Quick Room
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Quick Actions */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to="/admin/questions">
                  <Button variant="outline" className="w-full justify-start">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Manage Questions
                  </Button>
                </Link>
                <Link to="/admin/rooms/new">
                  <Button variant="outline" className="w-full justify-start">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Room
                  </Button>
                </Link>
                <Button 
                  onClick={createQuickRoom}
                  variant="outline" 
                  className="w-full justify-start"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Quick Start Game
                </Button>
              </CardContent>
            </Card>

            {/* Recent Questions */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Recent Questions
                </CardTitle>
                <CardDescription>
                  Your latest questions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {questions.length === 0 ? (
                  <div className="text-center py-6">
                    <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground mb-3">
                      No questions yet
                    </p>
                    <Link to="/admin/questions">
                      <Button size="sm">Create Questions</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {questions.map((question) => (
                      <div key={question.id} className="p-3 bg-muted rounded-lg">
                        <p className="font-medium text-sm">{question.title}</p>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-muted-foreground">
                            {question.folder}
                          </span>
                          <span className="text-xs font-medium">
                            {question.points}pts
                          </span>
                        </div>
                      </div>
                    ))}
                    <Link to="/admin/questions">
                      <Button variant="outline" size="sm" className="w-full">
                        View All Questions
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Active Rooms */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Your Game Rooms
                  </div>
                  <Link to="/admin/rooms/new">
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      New Room
                    </Button>
                  </Link>
                </CardTitle>
                <CardDescription>
                  Manage and monitor your quiz rooms
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rooms.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No rooms yet</h3>
                    <p className="text-muted-foreground mb-6">
                      Create your first quiz room to get started
                    </p>
                    <div className="space-x-4">
                      <Button onClick={createQuickRoom}>
                        Quick Room
                      </Button>
                      <Link to="/admin/rooms/new">
                        <Button variant="outline">
                          Custom Room
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {rooms.map((room) => (
                      <div key={room.id} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold">{room.name}</h4>
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-sm text-muted-foreground">
                                Code: <span className="font-mono font-bold">{room.code}</span>
                              </span>
                              <span className="text-sm text-muted-foreground">
                                {room.participant_count} participants
                              </span>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                room.status === 'WAITING' ? 'bg-yellow-100 text-yellow-800' :
                                room.status === 'QUESTION_ACTIVE' ? 'bg-green-100 text-green-800' :
                                room.status === 'SCOREBOARD' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {room.status}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Link to={`/game/${room.id}/admin`}>
                              <Button size="sm">
                                <Play className="w-4 h-4 mr-2" />
                                Manage
                              </Button>
                            </Link>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => deleteRoom(room.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}