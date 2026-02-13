-- Seed Data for Job Match Scorer
-- This file contains SQL to create test accounts and sample data
-- Run this AFTER running supabase-schema.sql and creating auth users

-- IMPORTANT: This script automatically fetches user IDs from auth.users by email
-- No need to manually copy UUIDs!

DO $$
DECLARE
  employer1_id UUID;
  employer2_id UUID;
  candidate1_id UUID;
  candidate2_id UUID;
  candidate3_id UUID;
  senior_fullstack_job_id UUID;
  frontend_job_id UUID;
  backend_job_id UUID;
  junior_job_id UUID;
BEGIN
  -- Get user IDs from auth.users by email
  SELECT id INTO employer1_id FROM auth.users WHERE email = 'employer1@test.com';
  SELECT id INTO employer2_id FROM auth.users WHERE email = 'employer2@test.com';
  SELECT id INTO candidate1_id FROM auth.users WHERE email = 'candidate1@test.com';
  SELECT id INTO candidate2_id FROM auth.users WHERE email = 'candidate2@test.com';
  SELECT id INTO candidate3_id FROM auth.users WHERE email = 'candidate3@test.com';
  
  -- Check if all users exist
  IF employer1_id IS NULL THEN
    RAISE EXCEPTION 'User employer1@test.com not found in auth.users. Please create this user first.';
  END IF;
  IF employer2_id IS NULL THEN
    RAISE EXCEPTION 'User employer2@test.com not found in auth.users. Please create this user first.';
  END IF;
  IF candidate1_id IS NULL THEN
    RAISE EXCEPTION 'User candidate1@test.com not found in auth.users. Please create this user first.';
  END IF;
  IF candidate2_id IS NULL THEN
    RAISE EXCEPTION 'User candidate2@test.com not found in auth.users. Please create this user first.';
  END IF;
  IF candidate3_id IS NULL THEN
    RAISE EXCEPTION 'User candidate3@test.com not found in auth.users. Please create this user first.';
  END IF;
  
  RAISE NOTICE 'All users found! Creating profiles...';
  
  -- EMPLOYER PROFILES
  INSERT INTO profiles (id, email, full_name, role, company_name, phone, location, bio) VALUES
  (employer1_id, 'employer1@test.com', 'Sarah Johnson', 'employer', 'TechCorp Inc', '+1-555-0101', 'San Francisco, CA', 'Hiring manager at TechCorp, looking for talented developers to join our team.'),
  (employer2_id, 'employer2@test.com', 'Michael Chen', 'employer', 'StartupHub', '+1-555-0102', 'New York, NY', 'Founder of StartupHub, building the future of work.');
  
  RAISE NOTICE 'Employer profiles created!';
  
  -- CANDIDATE PROFILES
  INSERT INTO profiles (id, email, full_name, role, phone, location, bio, skills, experience_years) VALUES
  (candidate1_id, 'candidate1@test.com', 'Emily Rodriguez', 'candidate', '+1-555-0201', 'Austin, TX', 'Full-stack developer with 5 years of experience in React and Node.js. Passionate about building scalable web applications.', ARRAY['JavaScript', 'React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'], 5),
  (candidate2_id, 'candidate2@test.com', 'James Wilson', 'candidate', '+1-555-0202', 'Seattle, WA', 'Backend engineer specializing in microservices architecture. Strong experience with Python and cloud infrastructure.', ARRAY['Python', 'Django', 'Docker', 'Kubernetes', 'AWS', 'MongoDB'], 7),
  (candidate3_id, 'candidate3@test.com', 'Priya Patel', 'candidate', '+1-555-0203', 'Remote', 'Junior developer eager to learn and grow. Recent bootcamp graduate with projects in React and Express.', ARRAY['JavaScript', 'React', 'HTML', 'CSS', 'Git'], 1);
  
  RAISE NOTICE 'Candidate profiles created!';
  
  -- SAMPLE JOBS
  INSERT INTO jobs (employer_id, title, description, requirements, location, job_type, salary_range, experience_required, skills_required, status) VALUES
  (
    employer1_id,
    'Senior Full-Stack Developer',
    'We are looking for an experienced full-stack developer to join our engineering team. You will be responsible for designing, developing, and maintaining our web applications. This role offers the opportunity to work on cutting-edge technologies and make a significant impact on our product.

Key Responsibilities:
- Design and develop scalable web applications
- Collaborate with product managers and designers
- Write clean, maintainable code
- Mentor junior developers
- Participate in code reviews and technical discussions',
    'Required Qualifications:
- 5+ years of professional software development experience
- Strong proficiency in JavaScript/TypeScript
- Experience with React and Node.js
- Knowledge of SQL and NoSQL databases
- Understanding of RESTful APIs and microservices
- Bachelor''s degree in Computer Science or equivalent

Preferred Qualifications:
- Experience with AWS or other cloud platforms
- Knowledge of CI/CD pipelines
- Contributions to open-source projects',
    'San Francisco, CA',
    'full-time',
    '$120,000 - $180,000',
    '5+ years',
    ARRAY['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS'],
    'open'
  ) RETURNING id INTO senior_fullstack_job_id;
  
  INSERT INTO jobs (employer_id, title, description, requirements, location, job_type, salary_range, experience_required, skills_required, status) VALUES
  (
    employer1_id,
    'Frontend Developer',
    'Join our team as a Frontend Developer and help us create beautiful, responsive user interfaces. You will work closely with our design team to bring mockups to life and ensure a seamless user experience across all devices.',
    'Requirements:
- 3+ years of frontend development experience
- Expert knowledge of HTML, CSS, and JavaScript
- Strong experience with React
- Understanding of responsive design principles
- Experience with modern build tools (Webpack, Vite, etc.)
- Portfolio showcasing previous work',
    'San Francisco, CA or Remote',
    'full-time',
    '$90,000 - $130,000',
    '3+ years',
    ARRAY['JavaScript', 'React', 'HTML', 'CSS', 'TypeScript'],
    'open'
  ) RETURNING id INTO frontend_job_id;
  
  INSERT INTO jobs (employer_id, title, description, requirements, location, job_type, salary_range, experience_required, skills_required, status) VALUES
  (
    employer2_id,
    'Backend Engineer',
    'StartupHub is seeking a talented Backend Engineer to help build our scalable infrastructure. You will design and implement APIs, work with databases, and ensure our systems can handle growing user demand.',
    'Requirements:
- 4+ years of backend development experience
- Strong proficiency in Python or Node.js
- Experience with RESTful API design
- Knowledge of database optimization
- Understanding of microservices architecture
- Experience with Docker and Kubernetes preferred',
    'New York, NY',
    'full-time',
    '$110,000 - $160,000',
    '4+ years',
    ARRAY['Python', 'Node.js', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS'],
    'open'
  ) RETURNING id INTO backend_job_id;
  
  INSERT INTO jobs (employer_id, title, description, requirements, location, job_type, salary_range, experience_required, skills_required, status) VALUES
  (
    employer2_id,
    'Junior Software Developer',
    'Perfect opportunity for recent graduates or career switchers! Join our supportive team and grow your skills while working on real projects. We provide mentorship and training to help you succeed.',
    'Requirements:
- Bachelor''s degree in Computer Science or related field, or bootcamp certification
- Basic understanding of programming fundamentals
- Knowledge of at least one programming language (JavaScript, Python, etc.)
- Eagerness to learn and grow
- Good communication skills
- Portfolio of personal projects or contributions',
    'New York, NY or Remote',
    'full-time',
    '$60,000 - $80,000',
    '0-2 years',
    ARRAY['JavaScript', 'React', 'Git', 'HTML', 'CSS'],
    'open'
  ) RETURNING id INTO junior_job_id;
  
  RAISE NOTICE 'Jobs created!';
  
  -- SAMPLE APPLICATIONS
  INSERT INTO applications (job_id, candidate_id, cover_letter, status) VALUES
  (senior_fullstack_job_id, candidate1_id, 
   'I am excited to apply for the Senior Full-Stack Developer position at TechCorp. With 5 years of experience in React and Node.js, I have built scalable web applications that serve thousands of users. My expertise in TypeScript and PostgreSQL aligns perfectly with your tech stack, and I am passionate about writing clean, maintainable code. I would love to contribute to your team and help build innovative solutions.', 
   'pending'),
  
  (senior_fullstack_job_id, candidate2_id, 
   'With 7 years of backend engineering experience, I am well-suited for the Senior Full-Stack Developer role. While my primary expertise is in Python and microservices, I have also worked extensively with Node.js and have strong database optimization skills. I am excited about the opportunity to leverage my cloud infrastructure knowledge and contribute to your platform''s scalability.', 
   'pending'),
  
  (frontend_job_id, candidate1_id, 
   'I would love to join your team as a Frontend Developer. My passion lies in creating beautiful, responsive user interfaces that provide excellent user experiences. I have deep expertise in React and have worked closely with design teams to bring mockups to life. I am proficient in modern CSS, HTML5, and have experience with various build tools including Webpack and Vite.', 
   'pending'),
  
  (backend_job_id, candidate2_id, 
   'The Backend Engineer position at StartupHub is exactly what I am looking for. My 7 years of experience in building microservices architecture using Python and Docker makes me a strong fit. I have designed and implemented RESTful APIs that handle millions of requests daily, and I am experienced with Kubernetes orchestration and AWS cloud services. I am excited to help build your scalable infrastructure.', 
   'pending'),
  
  (junior_job_id, candidate3_id, 
   'As a recent bootcamp graduate, I am eager to start my career at StartupHub as a Junior Software Developer. While I may have limited professional experience, I have completed several full-stack projects using React and Express, and I am a fast learner who is passionate about coding. I am excited about the mentorship opportunities and the chance to grow my skills in a supportive team environment.', 
   'pending'),
   
  (junior_job_id, candidate1_id, 
   'Although I have 5 years of experience, I am drawn to the Junior Software Developer role because of the strong emphasis on mentorship and growth at StartupHub. I believe my experience could be valuable in helping guide the team, while I would also appreciate the structured learning environment. I am always looking to learn new technologies and improve my craft.', 
   'pending');
  
  RAISE NOTICE 'Applications created!';
  RAISE NOTICE 'Seed data completed successfully! You can now login and test the application.';
  
END $$;

-- Success message
SELECT 'Seed data has been successfully created!' as message,
       'Login as employer1@test.com to see jobs with applications' as next_step_1,
       'Login as candidate1@test.com to see your applications' as next_step_2,
       'Click "Analyze Candidate with AI" to generate compatibility scores' as next_step_3;
