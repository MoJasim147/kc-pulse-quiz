import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Question {
  id: string;
  title: string;
  question_text: string;
  options: string[];
  points: number;
}

interface QuestionCardProps {
  question: Question;
  onAnswer: (answer: string) => void;
  disabled?: boolean;
  selectedAnswer?: string;
  showCorrect?: boolean;
  correctAnswer?: string;
}

export const QuestionCard = ({ 
  question, 
  onAnswer, 
  disabled = false,
  selectedAnswer,
  showCorrect = false,
  correctAnswer
}: QuestionCardProps) => {
  const [localSelected, setLocalSelected] = useState<string | null>(selectedAnswer || null);

  const handleAnswerSelect = (answer: string) => {
    if (disabled) return;
    setLocalSelected(answer);
    onAnswer(answer);
  };

  const getOptionClass = (option: string) => {
    if (!showCorrect && !localSelected) {
      return "border-border hover:border-game-primary hover:bg-game-primary/5";
    }
    
    if (showCorrect) {
      if (option === correctAnswer) {
        return "border-game-success bg-game-success/10 text-game-success";
      }
      if (option === localSelected && option !== correctAnswer) {
        return "border-game-danger bg-game-danger/10 text-game-danger";
      }
      return "border-border text-muted-foreground";
    }
    
    if (option === localSelected) {
      return "border-game-primary bg-game-primary/10 text-game-primary";
    }
    
    return "border-border hover:border-game-primary hover:bg-game-primary/5";
  };

  return (
    <Card className="w-full max-w-2xl mx-auto animate-fade-in">
      <CardHeader className="text-center pb-6">
        <CardTitle className="text-2xl font-bold text-foreground mb-2">
          {question.title}
        </CardTitle>
        <p className="text-lg text-muted-foreground leading-relaxed">
          {question.question_text}
        </p>
        <div className="flex justify-center items-center gap-2 text-sm text-muted-foreground">
          <span>Points:</span>
          <span className="font-semibold text-game-primary">{question.points}</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {question.options.map((option, index) => (
          <Button
            key={index}
            variant="outline"
            onClick={() => handleAnswerSelect(option)}
            disabled={disabled}
            className={cn(
              "w-full p-4 h-auto text-left justify-start transition-all duration-200",
              "text-base font-medium",
              getOptionClass(option)
            )}
          >
            <span className="mr-3 font-bold text-muted-foreground">
              {String.fromCharCode(65 + index)}.
            </span>
            {option}
          </Button>
        ))}
      </CardContent>
    </Card>
  );
};