import { useState, useEffect } from 'react';
import { Navigate, useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useRoomRealtime } from '@/hooks/useRealtime';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { RoomCode } from '@/components/RoomCode';
import { Leaderboard } from '@/components/Leaderboard';
import { QuestionCard } from '@/components/QuestionCard';
import { Timer } from '@/components/Timer';
import { useGameTimer } from '@/hooks/useGameTimer';
import { ArrowLeft, Play, SkipForward, Square, Users, Brain } from 'lucide-react';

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

export default function GameAdmin() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const { room, participants, answers } = useRoomRealtime(roomId!);
  const [questions, setQuestions] = useState<RoomQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<RoomQuestion | null>(null);
  const [loading, setLoading] = useState(true);

  const { timeLeft, isActive, start, stop, reset } = useGameTimer(
    room?.question_time_limit || 30,
    () => handleTimeUp()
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
    }
  }, [room, questions]);

  useEffect(() => {
    if (room?.question_time_limit) {
      reset(room.question_time_limit);
    }
  }, [room?.question_time_limit, reset]);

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

  const handleTimeUp = async () => {
    if (room?.status === 'QUESTION_ACTIVE') {
      await updateRoomStatus('SCOREBOARD');
    }
  };

  const updateRoomStatus = async (status: string, questionIndex?: number) => {
    try {
      const updates: any = { status };
      if (questionIndex !== undefined) {
        updates.current_question_index = questionIndex;
      }

      const { error } = await supabase
        .from('rooms')
        .update(updates)
        .eq('id', roomId);

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Error updating room",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const launchQuestion = async () => {
    if (!currentQuestion) return;
    
    await updateRoomStatus('QUESTION_ACTIVE');
    reset(room?.question_time_limit || 30);
    start();
  };

  const showScoreboard = async () => {
    stop();
    await updateRoomStatus('SCOREBOARD');
    await calculateScores();
  };

  const nextQuestion = async () => {
    const nextIndex = (room?.current_question_index || 0) + 1;
    
    if (nextIndex >= questions.length) {
      await updateRoomStatus('FINISHED');
      toast({
        title: "Game finished!",
        description: "All questions have been completed.",
      });
      return;
    }

    await updateRoomStatus('QUESTION_ACTIVE', nextIndex);
    reset(room?.question_time_limit || 30);
    start();
  };

  const calculateScores = async () => {
    if (!currentQuestion) return;

    try {
      // Get all answers for current question
      const currentAnswers = answers.filter(a => a.question_id === currentQuestion.questions.id);
      
      // Calculate points for each answer
      for (const answer of currentAnswers) {
        const isCorrect = answer.answer === currentQuestion.questions.correct_answer;
        const basePoints = currentQuestion.questions.points;
        const timeBonus = answer.time_taken ? Math.max(0, basePoints * (1 - answer.time_taken / (room?.question_time_limit! * 1000))) : 0;
        const pointsEarned = isCorrect ? Math.round(basePoints + timeBonus) : 0;

        // Update answer with calculated points
        await supabase
          .from('answers')
          .update({
            is_correct: isCorrect,
            points_earned: pointsEarned
          })
          .eq('id', answer.id);

        // Update participant score
        if (isCorrect) {
          const participant = participants.find(p => p.user_id === answer.user_id);
          if (participant) {
            await supabase
              .from('participants')
              .update({
                score: participant.score + pointsEarned
              })
              .eq('id', participant.id);
          }
        }
      }
    } catch (error: any) {
      toast({
        title: "Error calculating scores",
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
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-game-primary/10 via-background to-game-secondary/10 flex items-center justify-center">
        <Card>
          <CardContent className="text-center p-8">
            <h2 className="text-xl font-bold mb-2">Room not found</h2>
            <p className="text-muted-foreground mb-4">The game room could not be found.</p>
            <Link to="/admin">
              <Button>Back to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestionAnswers = currentQuestion ? 
    answers.filter(a => a.question_id === currentQuestion.questions.id) : [];
  const allAnswered = participants.length > 0 && currentQuestionAnswers.length === participants.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-primary/10 via-background to-game-secondary/10">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">{room.name}</h1>
              <p className="text-sm text-muted-foreground">
                Question {(room.current_question_index || 0) + 1} of {questions.length}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              room.status === 'WAITING' ? 'bg-yellow-100 text-yellow-800' :
              room.status === 'QUESTION_ACTIVE' ? 'bg-green-100 text-green-800' :
              room.status === 'SCOREBOARD' ? 'bg-blue-100 text-blue-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {room.status}
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Game Control */}
          <div className="lg:col-span-2 space-y-6">
            {room.status === 'WAITING' && (
              <Card>
                <CardHeader className="text-center">
                  <CardTitle>Game Lobby</CardTitle>
                  <CardDescription>Waiting for participants to join</CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <RoomCode 
                    code={room.code} 
                    roomUrl={`${window.location.origin}/join?code=${room.code}`}
                    className="mb-6"
                  />
                  {questions.length === 0 ? (
                    <div className="py-8">
                      <Brain className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground mb-4">No questions added yet</p>
                      <Link to="/admin/questions">
                        <Button>Add Questions</Button>
                      </Link>
                    </div>
                  ) : (
                    <Button 
                      onClick={launchQuestion} 
                      size="lg"
                      disabled={participants.length === 0}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start Game
                    </Button>
                  )}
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
                  onAnswer={() => {}}
                  disabled={true}
                />
                <Card>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        Answers: {currentQuestionAnswers.length} / {participants.length}
                      </span>
                      <Button 
                        onClick={showScoreboard}
                        disabled={!allAnswered && isActive}
                      >
                        <Square className="w-4 h-4 mr-2" />
                        Show Results
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {room.status === 'SCOREBOARD' && (
              <div className="space-y-4">
                {currentQuestion && (
                  <QuestionCard
                    question={currentQuestion.questions}
                    onAnswer={() => {}}
                    disabled={true}
                    showCorrect={true}
                    correctAnswer={currentQuestion.questions.correct_answer}
                  />
                )}
                <Card>
                  <CardContent className="p-4 text-center">
                    <Button 
                      onClick={nextQuestion}
                      size="lg"
                    >
                      <SkipForward className="w-4 h-4 mr-2" />
                      {(room.current_question_index || 0) + 1 >= questions.length ? 'Finish Game' : 'Next Question'}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {room.status === 'FINISHED' && (
              <Card>
                <CardHeader className="text-center">
                  <CardTitle>🎉 Game Finished!</CardTitle>
                  <CardDescription>All questions have been completed</CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <Link to="/admin">
                    <Button>Back to Dashboard</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Participants */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Participants ({participants.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {participants.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">
                    No participants yet
                  </p>
                ) : (
                  <div className="space-y-2">
                    {participants.map((participant) => (
                      <div key={participant.id} className="flex justify-between items-center p-2 bg-muted rounded">
                        <span className="text-sm font-medium">{participant.display_name}</span>
                        <span className="text-sm text-muted-foreground">{participant.score}pts</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Leaderboard */}
            {participants.length > 0 && (
              <Leaderboard
                participants={participants}
                title="Live Scores"
                showPositions={true}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}