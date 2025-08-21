import { Navigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Trophy, Users, Brain, Zap, Crown, Target } from 'lucide-react';

export default function Landing() {
  const { user, signOut } = useAuth();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-primary/10 via-background to-game-secondary/10">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-game-primary rounded-lg flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">KCPRO</h1>
              <p className="text-xs text-muted-foreground">Knowledge Check Pro</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, <span className="font-medium text-foreground">{user.email}</span>
            </span>
            <Button variant="outline" onClick={handleSignOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Choose Your Role
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Join the ultimate real-time multiplayer knowledge challenge. 
            Host games as an admin or participate as a player.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-16">
          {/* Admin Card */}
          <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-2 hover:border-game-primary/50">
            <div className="absolute inset-0 bg-gradient-to-br from-game-primary/5 to-transparent" />
            <CardHeader className="relative text-center pb-6">
              <div className="w-16 h-16 bg-game-primary rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <Crown className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">Admin Panel</CardTitle>
              <CardDescription className="text-base">
                Create and manage quiz games
              </CardDescription>
            </CardHeader>
            <CardContent className="relative space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Brain className="w-5 h-5 text-game-primary" />
                  <span className="text-sm">Create question banks</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-game-primary" />
                  <span className="text-sm">Manage quiz rooms</span>
                </div>
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-game-primary" />
                  <span className="text-sm">Control game flow</span>
                </div>
                <div className="flex items-center gap-3">
                  <Trophy className="w-5 h-5 text-game-primary" />
                  <span className="text-sm">Live leaderboards</span>
                </div>
              </div>
              <Link to="/admin" className="block">
                <Button className="w-full mt-6" size="lg">
                  Enter Admin Panel
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Participant Card */}
          <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-2 hover:border-game-secondary/50">
            <div className="absolute inset-0 bg-gradient-to-br from-game-secondary/5 to-transparent" />
            <CardHeader className="relative text-center pb-6">
              <div className="w-16 h-16 bg-game-secondary rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <Target className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">Join Game</CardTitle>
              <CardDescription className="text-base">
                Participate in live quiz games
              </CardDescription>
            </CardHeader>
            <CardContent className="relative space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-game-secondary" />
                  <span className="text-sm">Real-time gameplay</span>
                </div>
                <div className="flex items-center gap-3">
                  <Trophy className="w-5 h-5 text-game-secondary" />
                  <span className="text-sm">Competitive scoring</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-game-secondary" />
                  <span className="text-sm">Multiplayer experience</span>
                </div>
                <div className="flex items-center gap-3">
                  <Target className="w-5 h-5 text-game-secondary" />
                  <span className="text-sm">Test your knowledge</span>
                </div>
              </div>
              <Link to="/join" className="block">
                <Button variant="secondary" className="w-full mt-6" size="lg">
                  Join a Game
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Features Section */}
        <div className="text-center">
          <h3 className="text-2xl font-bold text-foreground mb-8">Game Features</h3>
          <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            <div className="text-center">
              <div className="w-12 h-12 bg-game-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Zap className="w-6 h-6 text-game-primary" />
              </div>
              <h4 className="font-semibold text-foreground mb-2">Real-time Updates</h4>
              <p className="text-sm text-muted-foreground">
                Instant synchronization across all devices
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-game-secondary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-6 h-6 text-game-secondary" />
              </div>
              <h4 className="font-semibold text-foreground mb-2">Time-based Scoring</h4>
              <p className="text-sm text-muted-foreground">
                Faster answers earn more points
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-game-warning/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-game-warning" />
              </div>
              <h4 className="font-semibold text-foreground mb-2">Multiplayer Fun</h4>
              <p className="text-sm text-muted-foreground">
                Compete with friends and colleagues
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}