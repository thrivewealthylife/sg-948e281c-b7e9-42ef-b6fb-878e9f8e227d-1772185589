import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { courseService, type Course, type CourseModule, type CourseLesson } from "@/services/courseService";
import { pillarsService } from "@/services/pillarsService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  GripVertical, 
  BookOpen, 
  Video, 
  FileText,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { useRouter } from "next/router";
import ProtectedRoute from "@/components/ProtectedRoute";

function CourseBuilderPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  
  const [courses, setCourses] = useState<Course[]>([]);
  const [pillars, setPillars] = useState<any[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  
  // Form states
  const [showCourseDialog, setShowCourseDialog] = useState(false);
  const [showModuleDialog, setShowModuleDialog] = useState(false);
  const [showLessonDialog, setShowLessonDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  
  const [courseForm, setCourseForm] = useState({
    title: "",
    description: "",
    pillar_id: "",
    cover_image: "",
    is_published: false
  });
  
  const [moduleForm, setModuleForm] = useState({
    title: "",
    description: "",
    order_index: 0
  });
  
  const [lessonForm, setLessonForm] = useState({
    title: "",
    description: "",
    video_url: "",
    cover_image: "",
    duration_minutes: 0,
    content: "",
    journal_prompt: "",
    order_index: 0,
    is_locked: false
  });

  useEffect(() => {
    if (profile?.role !== "admin") {
      router.push("/");
      return;
    }
    loadData();
  }, [profile]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [coursesData, pillarsData] = await Promise.all([
        courseService.getAllCourses(),
        pillarsService.getAllPillars()
      ]);
      setCourses(coursesData);
      setPillars(pillarsData);
      
      if (coursesData.length > 0 && !selectedCourse) {
        handleSelectCourse(coursesData[0]);
      }
    } catch (error) {
      console.error("Failed to load data:", error);
      toast({
        title: "Error",
        description: "Failed to load course data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCourse = async (course: Course) => {
    setSelectedCourse(course);
    try {
      const modulesData = await courseService.getCourseModules(course.id);
      setModules(modulesData);
    } catch (error) {
      console.error("Failed to load modules:", error);
      toast({
        title: "Error",
        description: "Failed to load course modules",
        variant: "destructive"
      });
    }
  };

  const toggleModuleExpand = (moduleId: string) => {
    const newSet = new Set(expandedModules);
    if (newSet.has(moduleId)) {
      newSet.delete(moduleId);
    } else {
      newSet.add(moduleId);
    }
    setExpandedModules(newSet);
  };

  // Course CRUD
  const handleSaveCourse = async () => {
    try {
      if (editingItem) {
        await courseService.updateCourse(editingItem.id, courseForm);
        toast({ title: "Course updated successfully" });
      } else {
        await courseService.createCourse(courseForm);
        toast({ title: "Course created successfully" });
      }
      setShowCourseDialog(false);
      resetCourseFo