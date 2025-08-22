import { useState, useEffect } from 'react';
import { Navigate, useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useRoomRealtime } from '@/hooks/useRealtime';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Leaderboard } from '@/components/Leaderboard';
import { QuestionCard } from '@/components/QuestionCard';
import { Timer } from '@/components/Timer';
import { useGameTimer } from '@/hooks/useGameTimer';
import { ArrowLeft, Users, Trophy, Clock } from 'lucide-react';

interface RoomQuestion {
  id: string;
  question_order: number;
  questions: {
    id: string;
    title: string;
    question_text: string;
    options: string[];
    correct_answer: string;
    points: number;
  };
}

export default function GamePlay() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const { room, participants, answers } = useRoomRealtime(roomId!);
  const [questions, setQuestions] = useState<RoomQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<RoomQuestion | null>(null);
  const [myAnswer, setMyAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAnswered, setHasAnswered] = useState(false);

  const { timeLeft, isActive, start, stop, reset, getElapsedTime } = useGameTimer(
    room?.question_time_limit || 30
  );

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  useEffect(() => {
    fetchQuestions();
  }, [roomId]);

  useEffect(() => {
    if (room && questions.length > 0) {
      const current = questions.find(q => q.question_order === room.current_question_index);
      setCurrentQuestion(current || null);
      
      // Reset answer state when question changes
      if (current) {
        const existingAnswer = answers.find(a => 
          a.question_id === current.questions.id && 
          a.user_id === user.id
        );
        setMyAnswer(existingAnswer?.answer || null);
        setHasAnswered(!!existingAnswer);
      }
    }
  }, [room, questions, answers, user.id]);

  useEffect(() => {
    // Start timer when question becomes active
    if (room?.status === 'QUESTION_ACTIVE' && !isActive) {
      reset(room.question_time_limit || 30);
      start();
    } else if (room?.status !== 'QUESTION_ACTIVE' && isActive) {
      stop();
    }
  }, [room?.status, isActive, start, stop, reset, room?.question_time_limit]);

  const fetchQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('room_questions')
        .select(`
          id,
          question_order,
          questions (
            id,
            title,
            question_text,
            options,
            correct_answer,
            points
          )
        `)
        .eq('room_id', roomId)
        .order('question_order');

      if (error) throw error;
      setQuestions((data as RoomQuestion[]) || []);
    } catch (error: any) {
      toast({
        title: "Error loading questions",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (answer: string) => {
    if (!currentQuestion || hasAnswered) return;

    try {
      const timeElapsed = getElapsedTime();
      
      const { error } = await supabase
        .from('answers')
        .insert({
          room_id: roomId,
          question_id: currentQuestion.questions.id,
          user_id: user.id,
          answer: answer,
          time_taken: timeElapsed
        });

      if (error) throw error;

      setMyAnswer(answer);
      setHasAnswered(true);
      
      toast({
        title: "Answer submitted!",
        description: `You answered: ${answer}`,
      });
    } catch (error: any) {
      toast({
        title: "Error submitting answer",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-game-secondary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10 flex items-center justify-center">
        <Card>
          <CardContent className="text-center p-8">
            <h2 className="text-xl font-bold mb-2">Room not found</h2>
            <p className="text-muted-foreground mb-4">The game room could not be found.</p>
            <Link to="/join">
              <Button>Join Another Game</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const myParticipant = participants.find(p => p.user_id === user.id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Leave Game
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">{room.name}</h1>
              <p className="text-sm text-muted-foreground">
                Room: {room.code} • Question {(room.current_question_index || 0) + 1} of {questions.length}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {myParticipant && (
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Your Score</p>
                <p className="text-xl font-bold text-game-secondary">{myParticipant.score}</p>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Game Area */}
          <div className="lg:col-span-2 space-y-6">
            {room.status === 'WAITING' && (
              <Card>
                <CardHeader className="text-center">
                  <CardTitle>🎮 Game Lobby</CardTitle>
                  <CardDescription>Waiting for the game to start...</CardDescription>
                </CardHeader>
                <CardContent className="text-center py-8">
                  <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-semibold mb-2">
                    {participants.length} participant{participants.length !== 1 ? 's' : ''} joined
                  </p>
                  <p className="text-muted-foreground">
                    The game admin will start the game soon!
                  </p>
                </CardContent>
              </Card>
            )}

            {room.status === 'QUESTION_ACTIVE' && currentQuestion && (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <Timer 
                    timeLeft={timeLeft} 
                    totalTime={room.question_time_limit || 30}
                  />
                </div>
                <QuestionCard
                  question={currentQuestion.questions}
                  onAnswer={submitAnswer}
                  disabled={hasAnswered}
                  selectedAnswer={myAnswer || undefined}
                />
                {hasAnswered && (
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2 text-game-success">
                        <Clock className="w-5 h-5" />
                        <span className="font-medium">Answer submitted! Waiting for other players...</span>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {room.status === 'SCOREBOARD' && (
              <div className="space-y-6">
                {currentQuestion && (
                  <QuestionCard
                    question={currentQuestion.questions}
                    onAnswer={() => {}}
                    disabled={true}
                    selectedAnswer={myAnswer || undefined}
                    showCorrect={true}
                    correctAnswer={currentQuestion.questions.correct_answer}
                  />
                )}
                <Card>
                  <CardContent className="p-6 text-center">
                    <Trophy className="w-12 h-12 text-game-warning mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">Question {(room.current_question_index || 0) + 1} Results</h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Your Answer</p>
                        <p className="font-medium">{myAnswer || 'No answer'}</p>
                      </div>
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-sm text-muted-foreground">Points Earned</p>
                        <p className="font-medium text-game-secondary">
                          {answers.find(a => a.question_id === currentQuestion?.questions.id && a.user_id === user.id)?.points_earned || 0}
                        </p>
                      </div>
                    </div>
                    <p className="text-muted-foreground">
                      Waiting for the next question...
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {room.status === 'FINISHED' && (
              <Card>
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">🎉 Game Finished!</CardTitle>
                  <CardDescription>Thanks for playing!</CardDescription>
                </CardHeader>
                <CardContent className="text-center py-6">
                  {myParticipant && (
                    <div className="mb-6">
                      <p className="text-lg mb-2">Your final score:</p>
                      <p className="text-4xl font-bold text-game-secondary">{myParticipant.score}</p>
                      <p className="text-sm text-muted-foreground">points</p>
                    </div>
                  )}
                  <div className="space-x-4">
                    <Link to="/">
                      <Button>Back to Home</Button>
                    </Link>
                    <Link to="/join">
                      <Button variant="outline">Join Another Game</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Current Score */}
            {myParticipant && (
              <Card>
                <CardHeader className="text-center">
                  <CardTitle className="text-lg">Your Score</CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <div className="text-3xl font-bold text-game-secondary mb-2">
                    {myParticipant.score}
                  </div>
                  <p className="text-sm text-muted-foreground">points</p>
                </CardContent>
              </Card>
            )}

            {/* Leaderboard */}
            {participants.length > 1 && (
              <Leaderboard
                participants={participants}
                currentUserId={user.id}
                title="Live Leaderboard"
                showPositions={true}
              />
            )}

            {/* Game Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Game Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Room Code</span>
                  <span className="font-mono font-bold">{room.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Players</span>
                  <span className="font-medium">{participants.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Questions</span>
                  <span className="font-medium">{questions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Time Limit</span>
                  <span className="font-medium">{room.question_time_limit}s</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}