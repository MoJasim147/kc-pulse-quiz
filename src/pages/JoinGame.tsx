import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Users, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function JoinGame() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [roomCode, setRoomCode] = useState(searchParams.get('code') || '');
  const [loading, setLoading] = useState(false);

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim()) {
      toast({
        title: "Room code required",
        description: "Please enter a room code to join.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Find room by code
      const { data: room, error: roomError } = await supabase
        .from('rooms')
        .select('id, name, status')
        .eq('code', roomCode.toUpperCase())
        .single();

      if (roomError || !room) {
        toast({
          title: "Room not found",
          description: "Please check the room code and try again.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Check if room is finished
      if (room.status === 'FINISHED') {
        toast({
          title: "Game finished",
          description: "This game has already ended.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Get user profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();

      if (profileError) {
        toast({
          title: "Profile error",
          description: "Could not load your profile. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Check if already in room
      const { data: existingParticipant } = await supabase
        .from('participants')
        .select('id')
        .eq('room_id', room.id)
        .eq('user_id', user.id)
        .single();

      if (!existingParticipant) {
        // Add participant to room
        const { error: participantError } = await supabase
          .from('participants')
          .insert({
            room_id: room.id,
            user_id: user.id,
            display_name: profile.display_name
          });

        if (participantError) {
          toast({
            title: "Failed to join room",
            description: participantError.message,
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
      }

      toast({
        title: "Joined room!",
        description: `Welcome to ${room.name}`,
      });

      // Navigate to participant view
      navigate(`/game/${room.id}/play`);
    } catch (error) {
      toast({
        title: "An error occurred",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        <Card className="w-full">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-game-secondary rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold">Join Game</CardTitle>
            <CardDescription>
              Enter the room code to join a live quiz game
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoinRoom} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="room-code">Room Code</Label>
                <Input
                  id="room-code"
                  type="text"
                  placeholder="Enter room code (e.g., ABC123)"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  className="text-center font-mono text-lg tracking-widest"
                  maxLength={6}
                  required
                />
                <p className="text-xs text-muted-foreground text-center">
                  Room codes are 6 characters long
                </p>
              </div>
              
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Joining room...
                  </>
                ) : (
                  'Join Room'
                )}
              </Button>
            </form>

            <div className="mt-8 p-4 bg-muted/50 rounded-lg">
              <h4 className="font-semibold text-sm mb-2">How to join:</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Get the room code from the game admin</li>
                <li>• Enter the code above and click "Join Room"</li>
                <li>• Wait in the lobby for the game to start</li>
                <li>• Answer questions as they appear</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}