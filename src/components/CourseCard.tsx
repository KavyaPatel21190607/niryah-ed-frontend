import { Clock, Users, Star, IndianRupee } from 'lucide-react';
import { Card, CardContent, CardFooter } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Course } from '../types';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface CourseCardProps {
  course: Course;
  enrolled?: boolean;
  progress?: number;
  onEnroll?: () => void;
  onContinue?: () => void;
}

export const CourseCard = ({ 
  course, 
  enrolled = false, 
  progress,
  onEnroll,
  onContinue 
}: CourseCardProps) => {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative aspect-video w-full overflow-hidden">
        <ImageWithFallback
          src={course.thumbnail}
          alt={course.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute right-2 top-2">
          <Badge variant={course.type === 'free' ? 'secondary' : 'default'}>
            {course.type === 'free' ? 'FREE' : 'PAID'}
          </Badge>
        </div>
      </div>
      
      <CardContent className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {course.category}
          </Badge>
        </div>
        
        <h3 className="mb-2 line-clamp-2">{course.title}</h3>
        
        <p className="mb-4 line-clamp-2 text-sm text-gray-600">
          {course.description}
        </p>
        
        <div className="mb-3 text-xs text-gray-500">
          By {course.teacherName}
        </div>
        
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {course.duration}
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            {course.students.toLocaleString()}
          </div>
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            {course.rating}
          </div>
        </div>
        
        {enrolled && progress !== undefined && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-gray-600">Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex items-center justify-between border-t p-4">
        {course.type === 'paid' && !enrolled && (
          <div className="flex items-center gap-1">
            <IndianRupee className="h-4 w-4" />
            <span>{course.price?.toLocaleString()}</span>
          </div>
        )}
        {course.type === 'free' && !enrolled && (
          <span className="text-green-600">Free Course</span>
        )}
        {enrolled && (
          <span className="text-sm text-gray-500">Enrolled</span>
        )}
        
        {enrolled ? (
          <Button size="sm" onClick={onContinue}>
            Continue Learning
          </Button>
        ) : (
          <Button size="sm" onClick={onEnroll}>
            {course.type === 'free' ? 'Enroll Now' : 'Buy Now'}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
};
