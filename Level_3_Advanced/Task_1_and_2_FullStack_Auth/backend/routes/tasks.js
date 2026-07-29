const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {

    const tasks = await Task.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    res.json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    console.error('[Tasks] GET error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tasks.',
    });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    console.error('[Tasks] GET/:id error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task.',
    });
  }
});

router.post(
  '/',
  [
    body('title')
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Title is required and must be under 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description cannot exceed 1000 characters'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high'])
      .withMessage('Priority must be low, medium, or high'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: errors.array()[0].msg,
          errors: errors.array(),
        });
      }

      const { title, description, priority } = req.body;

      const task = await Task.create({
        title,
        description: description || '',
        priority: priority || 'medium',
        user: req.user._id,
      });

      res.status(201).json({
        success: true,
        message: 'Task created successfully.',
        data: task,
      });
    } catch (error) {
      console.error('[Tasks] POST error:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to create task.',
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Title must be under 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description cannot exceed 1000 characters'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high'])
      .withMessage('Priority must be low, medium, or high'),
    body('completed')
      .optional()
      .isBoolean()
      .withMessage('Completed must be a boolean'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: errors.array()[0].msg,
          errors: errors.array(),
        });
      }

      const task = await Task.findOne({
        _id: req.params.id,
        user: req.user._id,
      });

      if (!task) {
        return res.status(404).json({
          success: false,
          message: 'Task not found.',
        });
      }

      const { title, description, priority, completed } = req.body;
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority !== undefined) task.priority = priority;
      if (completed !== undefined) task.completed = completed;

      await task.save();

      res.json({
        success: true,
        message: 'Task updated successfully.',
        data: task,
      });
    } catch (error) {
      console.error('[Tasks] PUT error:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to update task.',
      });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    console.error('[Tasks] DELETE error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to delete task.',
    });
  }
});

module.exports = router;
