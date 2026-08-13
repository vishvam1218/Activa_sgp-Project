from flask import Blueprint, request, jsonify, current_app
from datetime import datetime, timedelta
from app import db
from app.models import Course, Unit, Topic, Subtopic, StudyTask, Document
from app.middleware.auth import require_auth, get_current_user
from app.nlp.syllabus_detector import SyllabusDetector
from app.nlp.syllabus_extractor import SyllabusExtractor
from app.nlp.task_generator import TaskGenerator
from app.nlp.study_planner import StudyPlanner
from app.services.file_handler import FileHandlerService
from app.services.document_processing import DocumentProcessingService
import logging

syllabus_bp = Blueprint('syllabus', __name__)
logger = logging.getLogger(__name__)


@syllabus_bp.route('/analyze', methods=['POST'])
@require_auth
def analyze_syllabus():
    """
    Analyzes an uploaded document for syllabus detection and extracts full course hierarchy.
    """
    user = get_current_user()
    doc_id = request.json.get('document_id') if request.json else None

    if not doc_id:
        return jsonify({'success': False, 'message': 'Document ID is required.'}), 400

    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    text = doc.extracted_text
    if not text:
        handler = FileHandlerService(current_app.config['UPLOAD_FOLDER'])
        if handler.file_exists(doc.stored_filename):
            processor = DocumentProcessingService()
            file_path = handler.get_file_path(doc.stored_filename)
            res = processor.process(file_path, doc.file_type)
            text = res.get('full_text', '')

    detector = SyllabusDetector()
    detection = detector.classify(text or '')

    extractor = SyllabusExtractor()
    extracted = extractor.extract(text or '', doc.pages.order_by('page_number').all())

    return jsonify({
        'success': True,
        'data': {
            'document_id': doc.id,
            'document_name': doc.original_filename,
            'detection': detection,
            'extraction': extracted
        }
    })


@syllabus_bp.route('/courses', methods=['GET'])
@require_auth
def list_courses():
    """List all enrolled courses for current user."""
    user = get_current_user()
    courses = Course.query.filter_by(user_id=user.id).order_by(Course.created_at.desc()).all()
    return jsonify({
        'success': True,
        'data': {
            'courses': [c.to_dict(include_units=False) for c in courses]
        }
    })


@syllabus_bp.route('/courses/<int:course_id>', methods=['GET'])
@require_auth
def get_course(course_id):
    """Get detailed course information with units, topics, and subtopics."""
    user = get_current_user()
    course = Course.query.filter_by(id=course_id, user_id=user.id).first()
    if not course:
        return jsonify({'success': False, 'message': 'Course not found.'}), 404

    return jsonify({
        'success': True,
        'data': course.to_dict(include_units=True)
    })


@syllabus_bp.route('/courses/<int:course_id>/confirm', methods=['POST'])
@require_auth
def confirm_syllabus(course_id=None):
    """
    Save confirmed syllabus structure (Units -> Topics -> Subtopics) into database.
    """
    user = get_current_user()
    data = request.get_json() or {}

    doc_id = data.get('document_id')
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first() if doc_id else None

    # Create or update Course
    course = Course(
        user_id=user.id,
        document_id=doc.id if doc else None,
        course_name=data.get('course_name', 'Course Syllabus'),
        course_code=data.get('course_code'),
        department=data.get('department'),
        semester=data.get('semester'),
        academic_year=data.get('academic_year'),
        credits=data.get('credits'),
        total_hours=data.get('total_hours'),
        theory_hours=data.get('theory_hours'),
        practical_hours=data.get('practical_hours'),
        prerequisites=data.get('prerequisites'),
        objectives=data.get('objectives'),
        outcomes=data.get('outcomes'),
        description=data.get('description'),
    )
    db.session.add(course)
    db.session.commit()

    # Create Units, Topics, and Subtopics
    units_data = data.get('units', [])
    generator = TaskGenerator()

    for u_idx, u_data in enumerate(units_data, start=1):
        unit = Unit(
            course_id=course.id,
            unit_number=u_data.get('unit_number', f"Unit {u_idx}"),
            title=u_data.get('title', f"Unit {u_idx}"),
            description=u_data.get('description'),
            hours=u_data.get('hours', 6),
            source_page=u_data.get('source_page', 1),
            source_text=u_data.get('source_text', ''),
            confidence_score=u_data.get('confidence_score', 0.94),
        )
        db.session.add(unit)
        db.session.commit()

        topics_data = u_data.get('topics', [])
        for t_data in topics_data:
            topic = Topic(
                unit_id=unit.id,
                title=t_data.get('title', 'Syllabus Topic'),
                description=t_data.get('description'),
                topic_type=t_data.get('topic_type', 'theory'),
                hours=t_data.get('hours', 2),
                status='not_started',
                source_page=t_data.get('source_page', unit.source_page),
                source_text=t_data.get('source_text', ''),
                confidence_score=t_data.get('confidence_score', 0.92),
            )
            db.session.add(topic)
            db.session.commit()

            # Create subtopics
            for sub_data in t_data.get('subtopics', []):
                sub_title = sub_data.get('title') if isinstance(sub_data, dict) else str(sub_data)
                sub = Subtopic(
                    topic_id=topic.id,
                    title=sub_title,
                    description=sub_data.get('description') if isinstance(sub_data, dict) else None,
                    source_page=topic.source_page,
                    source_text=topic.source_text,
                )
                db.session.add(sub)

            # Auto generate study tasks for topic
            generated_tasks = generator.generate_tasks_for_topic(
                topic.title, topic.topic_type, t_data.get('subtopics', [])
            )

            for g_task in generated_tasks:
                st = StudyTask(
                    user_id=user.id,
                    course_id=course.id,
                    unit_id=unit.id,
                    topic_id=topic.id,
                    title=g_task['title'],
                    description=g_task['description'],
                    task_type=g_task['task_type'],
                    priority=g_task['priority'],
                    status='pending',
                    estimated_minutes=g_task['estimated_minutes'],
                )
                db.session.add(st)

            db.session.commit()

    return jsonify({
        'success': True,
        'message': f"Course '{course.course_name}' created successfully with units and topics.",
        'data': course.to_dict(include_units=True)
    }), 201


@syllabus_bp.route('/courses/<int:course_id>/generate-tasks', methods=['POST'])
@require_auth
def generate_course_tasks(course_id):
    """Regenerate study tasks for all topics in a course."""
    user = get_current_user()
    course = Course.query.filter_by(id=course_id, user_id=user.id).first()
    if not course:
        return jsonify({'success': False, 'message': 'Course not found.'}), 404

    generator = TaskGenerator()
    created_count = 0

    for unit in course.units:
        for topic in unit.topics:
            subtopics = [s.to_dict() for s in topic.subtopics]
            tasks = generator.generate_tasks_for_topic(topic.title, topic.topic_type, subtopics)
            for t in tasks:
                st = StudyTask(
                    user_id=user.id,
                    course_id=course.id,
                    unit_id=unit.id,
                    topic_id=topic.id,
                    title=t['title'],
                    description=t['description'],
                    task_type=t['task_type'],
                    priority=t['priority'],
                    status='pending',
                    estimated_minutes=t['estimated_minutes'],
                )
                db.session.add(st)
                created_count += 1

    db.session.commit()
    return jsonify({
        'success': True,
        'message': f"Generated {created_count} study tasks for {course.course_name}.",
        'data': {'generated_count': created_count}
    })


@syllabus_bp.route('/study-plan/generate', methods=['POST'])
@require_auth
def generate_study_plan():
    """Generates study schedule across date ranges with capacity check."""
    user = get_current_user()
    data = request.get_json() or {}

    course_id = data.get('course_id')
    course = Course.query.filter_by(id=course_id, user_id=user.id).first() if course_id else None

    start_str = data.get('start_date', datetime.utcnow().strftime('%Y-%m-%d'))
    target_str = data.get('target_date', (datetime.utcnow() + timedelta(days=30)).strftime('%Y-%m-%d'))
    hours_per_day = float(data.get('hours_per_day', 2.0))
    days_per_week = int(data.get('days_per_week', 6))

    try:
        start_date = datetime.strptime(start_str, '%Y-%m-%d')
        target_date = datetime.strptime(target_str, '%Y-%m-%d')
    except ValueError:
        return jsonify({'success': False, 'message': 'Invalid date format. Use YYYY-MM-DD.'}), 400

    if course:
        tasks_query = StudyTask.query.filter_by(course_id=course.id, user_id=user.id).all()
        # Update course exam date if provided
        course.exam_date = target_date
        db.session.commit()
    else:
        tasks_query = StudyTask.query.filter_by(user_id=user.id).all()

    tasks_list = [t.to_dict() for t in tasks_query]

    planner = StudyPlanner()
    plan_result = planner.generate_plan(tasks_list, start_date, target_date, hours_per_day, days_per_week)

    # Persist scheduled dates to StudyTask records
    for sched_t in plan_result['scheduled_tasks']:
        st_record = StudyTask.query.get(sched_t['id'])
        if st_record:
            st_record.scheduled_date = datetime.strptime(sched_t['scheduled_date'], '%Y-%m-%d')

    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Study plan generated successfully.',
        'data': plan_result
    })


@syllabus_bp.route('/study-plan', methods=['GET'])
@require_auth
def get_study_plan():
    """Fetch scheduled study tasks formatted for Calendar integration."""
    user = get_current_user()
    course_id = request.args.get('course_id', type=int)

    query = StudyTask.query.filter_by(user_id=user.id)
    if course_id:
        query = query.filter_by(course_id=course_id)

    tasks = query.order_by(StudyTask.scheduled_date.asc()).all()

    return jsonify({
        'success': True,
        'data': {
            'study_tasks': [t.to_dict() for t in tasks]
        }
    })


@syllabus_bp.route('/study-tasks/<int:task_id>', methods=['PATCH'])
@require_auth
def update_study_task(task_id):
    """Update study task details."""
    user = get_current_user()
    task = StudyTask.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    data = request.get_json() or {}
    if 'title' in data: task.title = data['title']
    if 'priority' in data: task.priority = data['priority']
    if 'estimated_minutes' in data: task.estimated_minutes = int(data['estimated_minutes'])
    if 'scheduled_date' in data and data['scheduled_date']:
        try:
            task.scheduled_date = datetime.strptime(data['scheduled_date'], '%Y-%m-%d')
        except ValueError: pass

    db.session.commit()
    return jsonify({'success': True, 'data': task.to_dict()})


@syllabus_bp.route('/study-tasks/<int:task_id>/status', methods=['PATCH'])
@require_auth
def update_task_status(task_id):
    """Update study task status (completed / pending) and trigger revision tasks on completion."""
    user = get_current_user()
    task = StudyTask.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    data = request.get_json() or {}
    new_status = data.get('status', 'completed')

    task.status = new_status
    if new_status == 'completed':
        task.completed_at = datetime.utcnow()

    # Update Topic status automatically
    topic = Topic.query.get(task.topic_id)
    if topic:
        topic_tasks = topic.study_tasks.all()
        completed_count = sum(1 for t in topic_tasks if t.status == 'completed')
        if completed_count == len(topic_tasks) and len(topic_tasks) > 0:
            topic.status = 'completed'
            
            # Generate Spaced Repetition Revision Tasks if enabled
            if data.get('schedule_revisions', True):
                planner = StudyPlanner()
                rev_items = planner.generate_revision_tasks(topic.title, datetime.utcnow())
                for rev in rev_items:
                    rev_st = StudyTask(
                        user_id=user.id,
                        course_id=task.course_id,
                        unit_id=task.unit_id,
                        topic_id=topic.id,
                        title=rev['title'],
                        description=rev['description'],
                        task_type=rev['task_type'],
                        priority=rev['priority'],
                        status='pending',
                        scheduled_date=datetime.strptime(rev['scheduled_date'], '%Y-%m-%d'),
                        estimated_minutes=rev['estimated_minutes'],
                    )
                    db.session.add(rev_st)
        elif completed_count > 0:
            topic.status = 'in_progress'

    db.session.commit()
    return jsonify({'success': True, 'data': task.to_dict()})


@syllabus_bp.route('/study-tasks/<int:task_id>', methods=['DELETE'])
@require_auth
def delete_study_task(task_id):
    """Delete study task."""
    user = get_current_user()
    task = StudyTask.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    db.session.delete(task)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Task deleted successfully.'})


@syllabus_bp.route('/courses/<int:course_id>/progress', methods=['GET'])
@require_auth
def get_course_progress(course_id):
    """Calculates course progress, unit breakdown, and exam readiness score."""
    user = get_current_user()
    course = Course.query.filter_by(id=course_id, user_id=user.id).first()
    if not course:
        return jsonify({'success': False, 'message': 'Course not found.'}), 404

    all_topics = Topic.query.join(Unit).filter(Unit.course_id == course.id).all()
    all_tasks = StudyTask.query.filter_by(course_id=course.id, user_id=user.id).all()

    completed_topics = sum(1 for t in all_topics if t.status == 'completed')
    completed_tasks = sum(1 for t in all_tasks if t.status == 'completed')

    planner = StudyPlanner()
    readiness = planner.calculate_exam_readiness(
        len(all_topics), completed_topics, len(all_tasks), completed_tasks, course.exam_date
    )

    return jsonify({
        'success': True,
        'data': {
            'course': course.to_dict(include_units=True),
            'exam_readiness': readiness
        }
    })
