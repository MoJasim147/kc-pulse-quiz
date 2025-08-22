-- Create a trigger function to automatically calculate scoring when answers are submitted
CREATE OR REPLACE FUNCTION calculate_answer_score()
RETURNS TRIGGER AS $$
DECLARE
  question_points INTEGER;
  room_time_limit INTEGER;
  base_score INTEGER;
  time_bonus INTEGER;
  final_score INTEGER;
BEGIN
  -- Get question points and room time limit
  SELECT q.points, r.question_time_limit
  INTO question_points, room_time_limit
  FROM questions q
  JOIN room_questions rq ON rq.question_id = q.id
  JOIN rooms r ON r.id = rq.room_id
  WHERE q.id = NEW.question_id AND r.id = NEW.room_id;

  -- Calculate score if answer is correct
  IF NEW.answer = (SELECT correct_answer FROM questions WHERE id = NEW.question_id) THEN
    NEW.is_correct = true;
    base_score = question_points;
    
    -- Calculate time bonus (faster answers get more points)
    -- Time bonus decreases linearly from 50% to 0% over the time limit
    IF NEW.time_taken IS NOT NULL AND NEW.time_taken < (room_time_limit * 1000) THEN
      time_bonus = ROUND(base_score * 0.5 * (1 - (NEW.time_taken::FLOAT / (room_time_limit * 1000))));
    ELSE
      time_bonus = 0;
    END IF;
    
    final_score = base_score + time_bonus;
    NEW.points_earned = final_score;
  ELSE
    NEW.is_correct = false;
    NEW.points_earned = 0;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to calculate score on answer insert
DROP TRIGGER IF EXISTS calculate_score_on_answer ON answers;
CREATE TRIGGER calculate_score_on_answer
  BEFORE INSERT ON answers
  FOR EACH ROW
  EXECUTE FUNCTION calculate_answer_score();

-- Create function to update participant scores
CREATE OR REPLACE FUNCTION update_participant_score()
RETURNS TRIGGER AS $$
BEGIN
  -- Update participant's total score
  UPDATE participants 
  SET score = (
    SELECT COALESCE(SUM(points_earned), 0)
    FROM answers 
    WHERE user_id = NEW.user_id AND room_id = NEW.room_id
  )
  WHERE user_id = NEW.user_id AND room_id = NEW.room_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update participant score when answer is inserted/updated
DROP TRIGGER IF EXISTS update_score_on_answer ON answers;
CREATE TRIGGER update_score_on_answer
  AFTER INSERT OR UPDATE ON answers
  FOR EACH ROW
  EXECUTE FUNCTION update_participant_score();