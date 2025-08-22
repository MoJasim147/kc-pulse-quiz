import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Plus, BookOpen, Trash2, Edit, Folder } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface Question {
  id: string;
  title: string;
  question_text: string;
  options: any; // Supabase Json type
  correct_answer: string;
  points: number;
  folder: string;
  created_at: string;
}

export default function Questions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [folders, setFolders] = useState<string[]>(['General']);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>('all');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    question_text: '',
    options: ['', '', '', ''],
    correct_answer: '',
    points: 100,
    folder: 'General'
  });

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('admin_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const questionList = (data || []).map(q => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : []
      }));
      setQuestions(questionList);
      
      // Extract unique folders
      const uniqueFolders = Array.from(new Set(questionList.map(q => q.folder || 'General')));
      setFolders(uniqueFolders.length > 0 ? uniqueFolders : ['General']);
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

  const resetForm = () => {
    setFormData({
      title: '',
      question_text: '',
      options: ['', '', '', ''],
      correct_answer: '',
      points: 100,
      folder: 'General'
    });
    setEditingQuestion(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.question_text || !formData.correct_answer) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (formData.options.filter(opt => opt.trim()).length < 2) {
      toast({
        title: "Validation Error", 
        description: "Please provide at least 2 answer options",
        variant: "destructive",
      });
      return;
    }

    try {
      const questionData = {
        title: formData.title,
        question_text: formData.question_text,
        options: formData.options.filter(opt => opt.trim()),
        correct_answer: formData.correct_answer,
        points: formData.points,
        folder: formData.folder,
        admin_id: user.id
      };

      if (editingQuestion) {
        const { error } = await supabase
          .from('questions')
          .update(questionData)
          .eq('id', editingQuestion.id);
        
        if (error) throw error;
        
        toast({
          title: "Question updated!",
          description: "Your question has been updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('questions')
          .insert(questionData);
        
        if (error) throw error;
        
        toast({
          title: "Question created!",
          description: "Your question has been added successfully.",
        });
      }

      setShowCreateDialog(false);
      resetForm();
      fetchQuestions();
    } catch (error: any) {
      toast({
        title: "Error saving question",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteQuestion = async (questionId: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      const { error } = await supabase
        .from('questions')
        .delete()
        .eq('id', questionId);

      if (error) throw error;

      toast({
        title: "Question deleted",
        description: "The question has been removed.",
      });
      
      fetchQuestions();
    } catch (error: any) {
      toast({
        title: "Error deleting question",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const startEdit = (question: Question) => {
    setFormData({
      title: question.title,
      question_text: question.question_text,
      options: [...question.options, '', '', '', ''].slice(0, 4), // Ensure 4 slots
      correct_answer: question.correct_answer,
      points: question.points,
      folder: question.folder
    });
    setEditingQuestion(question);
    setShowCreateDialog(true);
  };

  const filteredQuestions = selectedFolder === 'all' 
    ? questions 
    : questions.filter(q => q.folder === selectedFolder);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-game-secondary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading questions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-game-secondary/10 via-background to-game-primary/10">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/admin">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Question Bank</h1>
                <p className="text-sm text-muted-foreground">
                  Manage your quiz questions
                </p>
              </div>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Question
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingQuestion ? 'Edit Question' : 'Create New Question'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingQuestion ? 'Update your question details below.' : 'Add a new question to your question bank.'}
                  </DialogDescription>
                </DialogHeader>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="title">Question Title</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Enter question title"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="folder">Folder</Label>
                      <Select value={formData.folder} onValueChange={(value) => setFormData(prev => ({ ...prev, folder: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {folders.map(folder => (
                            <SelectItem key={folder} value={folder}>{folder}</SelectItem>
                          ))}
                          <SelectItem value="new">+ Create New Folder</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="question_text">Question Text</Label>
                    <Textarea
                      id="question_text"
                      value={formData.question_text}
                      onChange={(e) => setFormData(prev => ({ ...prev, question_text: e.target.value }))}
                      placeholder="Enter your question"
                      rows={3}
                      required
                    />
                  </div>

                  <div>
                    <Label>Answer Options</Label>
                    <div className="space-y-2 mt-2">
                      {formData.options.map((option, index) => (
                        <Input
                          key={index}
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...formData.options];
                            newOptions[index] = e.target.value;
                            setFormData(prev => ({ ...prev, options: newOptions }));
                          }}
                          placeholder={`Option ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="correct_answer">Correct Answer</Label>
                      <Select value={formData.correct_answer} onValueChange={(value) => setFormData(prev => ({ ...prev, correct_answer: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select correct answer" />
                        </SelectTrigger>
                        <SelectContent>
                          {formData.options.filter(opt => opt.trim()).map((option, index) => (
                            <SelectItem key={index} value={option}>{option}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="points">Points</Label>
                      <Input
                        id="points"
                        type="number"
                        value={formData.points}
                        onChange={(e) => setFormData(prev => ({ ...prev, points: parseInt(e.target.value) || 100 }))}
                        min="1"
                        max="1000"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">
                      {editingQuestion ? 'Update Question' : 'Create Question'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Filters */}
        <div className="mb-6">
          <div className="flex items-center gap-4">
            <Label htmlFor="folder-filter">Filter by folder:</Label>
            <Select value={selectedFolder} onValueChange={setSelectedFolder}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Folders</SelectItem>
                {folders.map(folder => (
                  <SelectItem key={folder} value={folder}>
                    <div className="flex items-center gap-2">
                      <Folder className="w-4 h-4" />
                      {folder}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Questions Grid */}
        {filteredQuestions.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No questions yet</h3>
              <p className="text-muted-foreground mb-6">
                {selectedFolder === 'all' 
                  ? "Create your first question to get started with quizzes." 
                  : `No questions found in "${selectedFolder}" folder.`}
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Question
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuestions.map((question) => (
              <Card key={question.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg line-clamp-2">{question.title}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Folder className="w-3 h-3" />
                        {question.folder}
                        <span className="ml-auto font-medium">{question.points}pts</span>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                    {question.question_text}
                  </p>
                  <div className="text-xs text-muted-foreground mb-4">
                    <span>{question.options.length} options</span>
                    <span className="mx-2">•</span>
                    <span>Created {new Date(question.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startEdit(question)}
                      className="flex-1"
                    >
                      <Edit className="w-3 h-3 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteQuestion(question.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}