import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, Medal, Award } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LeaderboardEntry {
  id: string;
  display_name: string;
  score: number;
  user_id: string;
}

interface LeaderboardProps {
  participants: LeaderboardEntry[];
  currentUserId?: string;
  title?: string;
  showPositions?: boolean;
}

export const Leaderboard = ({ 
  participants, 
  currentUserId,
  title = "Leaderboard",
  showPositions = true
}: LeaderboardProps) => {
  const sortedParticipants = [...participants].sort((a, b) => b.score - a.score);

  const getPositionIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">
          {position}
        </span>;
    }
  };

  const getPositionClass = (position: number) => {
    switch (position) {
      case 1:
        return "bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200";
      case 2:
        return "bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200";
      case 3:
        return "bg-gradient-to-r from-amber-50 to-amber-100 border-amber-200";
      default:
        return "bg-card";
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center pb-4">
        <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
          <Trophy className="w-6 h-6 text-game-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {sortedParticipants.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            No participants yet
          </p>
        ) : (
          sortedParticipants.map((participant, index) => {
            const position = index + 1;
            const isCurrentUser = participant.user_id === currentUserId;
            
            return (
              <div
                key={participant.id}
                className={cn(
                  "flex items-center justify-between p-4 rounded-lg border transition-all duration-200",
                  getPositionClass(position),
                  isCurrentUser && "ring-2 ring-game-primary ring-opacity-50",
                  "animate-slide-up"
                )}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center gap-4">
                  {showPositions && getPositionIcon(position)}
                  <div>
                    <p className={cn(
                      "font-semibold",
                      isCurrentUser ? "text-game-primary" : "text-foreground"
                    )}>
                      {participant.display_name}
                      {isCurrentUser && (
                        <Badge variant="secondary" className="ml-2 text-xs">
                          You
                        </Badge>
                      )}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className={cn(
                    "text-xl font-bold",
                    position <= 3 ? "text-game-primary" : "text-foreground"
                  )}>
                    {participant.score}
                  </p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};