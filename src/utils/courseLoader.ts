import coursesData from '../data/courses/index.json';
import type { CourseId, CourseMeta, LessonData } from '../types';

const lessonModules = import.meta.glob<{ default: LessonData }>(
  '../data/courses/*/*.json',
  { eager: true }
);

export const COURSES: CourseMeta[] = coursesData as CourseMeta[];

export const LESSONS: LessonData[] = Object.entries(lessonModules)
  .filter(([path]) => !path.endsWith('/index.json'))
  .map(([, mod]) => mod.default)
  .sort((a, b) => {
    const courseIndexA = COURSES.findIndex((c) => c.id === a.courseId);
    const courseIndexB = COURSES.findIndex((c) => c.id === b.courseId);
    if (courseIndexA !== courseIndexB) return courseIndexA - courseIndexB;
    return a.order - b.order;
  });

export function getCourseById(courseId: CourseId): CourseMeta {
  return COURSES.find((c) => c.id === courseId) ?? COURSES[0];
}

export function getLessonsForCourse(courseId: CourseId): LessonData[] {
  return LESSONS.filter((l) => l.courseId === courseId).sort(
    (a, b) => a.order - b.order
  );
}

export function getLessonById(lessonId: string): LessonData | undefined {
  return LESSONS.find((l) => l.id === lessonId);
}
