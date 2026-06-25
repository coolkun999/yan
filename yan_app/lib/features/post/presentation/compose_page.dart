import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/yan_widgets.dart';
import '../../../core/constants/app_constants.dart';
import '../../auth/presentation/auth_provider.dart';
import '../../feed/presentation/feed_provider.dart';

class ComposePage extends ConsumerStatefulWidget {
  const ComposePage({super.key});

  @override
  ConsumerState<ComposePage> createState() => _ComposePageState();
}

class _ComposePageState extends ConsumerState<ComposePage> {
  final _controller = TextEditingController();
  final _focusNode = FocusNode();
  final _imagePicker = ImagePicker();
  final List<String> _selectedImages = [];
  int _charCount = 0;
  final int _maxChars = AppConstants.maxPostLength;
  bool _isPosting = false;
  String? _location;
  List<String> _pollOptions = [];

  @override
  void initState() {
    super.initState();
    _controller.addListener(() => setState(() => _charCount = _controller.text.length));
    _focusNode.requestFocus();
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  bool get _canPost => _controller.text.trim().isNotEmpty && _charCount <= _maxChars && !_isPosting;

  Color get _counterColor {
    final remaining = _maxChars - _charCount;
    if (remaining < 0) return const Color(0xFFF4212E);
    if (remaining < 50) return const Color(0xFFF7A11C);
    return AppColors.text2;
  }

  Future<void> _pickImage() async {
    try {
      final XFile? image = await _imagePicker.pickImage(source: ImageSource.gallery, imageQuality: 80);
      if (image != null) setState(() => _selectedImages.add(image.path));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('选择图片失败: $e')));
    }
  }

  void _showEmojiPicker() {
    final emojis = [
      '😀','😂','🤣','😊','😍','🥰','😘','😜','🤔','😤','😭','😱','🥺','😴','🙄',
      '👍','👎','❤️','🔥','💯','✨','🎉','💪','🙏','👏','🤝','✌️','🤟','👀','💀',
      '☀️','🌙','⭐','🌈','🌧️','❄️','🌸','🍕','🍔','🍜','☕','🍺','🎵','🎮','⚽',
      '📱','💻','📷','🎬','📚','✈️','🚀','💡','🔑','🎁','🏠','🌍','⏰','📸','🖥️',
    ];
    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.bg2,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (ctx) => Container(
        height: 300,
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('表情', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500, color: AppColors.text)),
            const SizedBox(height: 12),
            Expanded(
              child: GridView.builder(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 8, mainAxisSpacing: 8, crossAxisSpacing: 8),
                itemCount: emojis.length,
                itemBuilder: (_, i) => GestureDetector(
                  onTap: () {
                    final pos = _controller.selection;
                    final text = _controller.text;
                    final newText = text.substring(0, pos.start) + emojis[i] + text.substring(pos.end);
                    _controller.text = newText;
                    _controller.selection = TextSelection.collapsed(offset: pos.start + emojis[i].length);
                    Navigator.pop(ctx);
                  },
                  child: Center(child: Text(emojis[i], style: const TextStyle(fontSize: 24))),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showGifPicker() {
    final urlController = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bg2,
        title: const Text('添加 GIF', style: TextStyle(color: AppColors.text)),
        content: TextField(
          controller: urlController,
          style: const TextStyle(color: AppColors.text),
          decoration: const InputDecoration(hintText: '输入 GIF 图片链接', hintStyle: TextStyle(color: AppColors.text2)),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('取消', style: TextStyle(color: AppColors.text2))),
          TextButton(
            onPressed: () {
              final url = urlController.text.trim();
              if (url.isNotEmpty) {
                final pos = _controller.selection;
                final text = _controller.text;
                final insert = '\n[GIF:$url]';
                final newText = text.substring(0, pos.start) + insert + text.substring(pos.end);
                _controller.text = newText;
              }
              Navigator.pop(ctx);
            },
            child: const Text('添加', style: TextStyle(color: AppColors.accent)),
          ),
        ],
      ),
    );
  }

  void _showPollCreator() {
    final opt1 = TextEditingController();
    final opt2 = TextEditingController();
    final opts = <TextEditingController>[];
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppColors.bg2,
          title: const Text('创建投票', style: TextStyle(color: AppColors.text)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: opt1, style: const TextStyle(color: AppColors.text), decoration: const InputDecoration(hintText: '选项 1', hintStyle: TextStyle(color: AppColors.text2))),
                const SizedBox(height: 8),
                TextField(controller: opt2, style: const TextStyle(color: AppColors.text), decoration: const InputDecoration(hintText: '选项 2', hintStyle: TextStyle(color: AppColors.text2))),
                ...opts.map((c) => Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: TextField(controller: c, style: const TextStyle(color: AppColors.text), decoration: InputDecoration(hintText: '选项 ${opts.length + 2}', hintStyle: const TextStyle(color: AppColors.text2))),
                )),
                if (opts.length < 4) ...[
                  const SizedBox(height: 8),
                  TextButton.icon(
                    onPressed: () => setDialogState(() => opts.add(TextEditingController())),
                    icon: const Icon(Icons.add, size: 16, color: AppColors.accent),
                    label: const Text('添加选项', style: TextStyle(color: AppColors.accent)),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('取消', style: TextStyle(color: AppColors.text2))),
            TextButton(
              onPressed: () {
                final options = [opt1.text.trim(), opt2.text.trim(), ...opts.map((c) => c.text.trim())].where((s) => s.isNotEmpty).toList();
                if (options.length >= 2) {
                  setState(() => _pollOptions = options);
                  final pollText = '\n📊 投票:\n${options.asMap().entries.map((e) => '  ${e.key + 1}. ${e.value}').join('\n')}';
                  _controller.text += pollText;
                }
                Navigator.pop(ctx);
              },
              child: const Text('创建', style: TextStyle(color: AppColors.accent)),
            ),
          ],
        ),
      ),
    );
  }

  void _showLocationPicker() {
    final locController = TextEditingController(text: _location ?? '');
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.bg2,
        title: const Text('添加位置', style: TextStyle(color: AppColors.text)),
        content: TextField(
          controller: locController,
          style: const TextStyle(color: AppColors.text),
          decoration: const InputDecoration(hintText: '输入位置，如：北京', hintStyle: TextStyle(color: AppColors.text2)),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('取消', style: TextStyle(color: AppColors.text2))),
          TextButton(
            onPressed: () {
              setState(() => _location = locController.text.trim().isEmpty ? null : locController.text.trim());
              Navigator.pop(ctx);
            },
            child: const Text('确定', style: TextStyle(color: AppColors.accent)),
          ),
        ],
      ),
    );
  }

  void _showDatePicker() async {
    final date = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
      builder: (ctx, child) => Theme(data: ThemeData.dark().copyWith(colorScheme: const ColorScheme.dark(primary: AppColors.accent, surface: AppColors.bg2)), child: child!),
    );
    if (date != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('已选择: ${date.month}月${date.day}日')));
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider);

    if (user == null) {
      return Scaffold(
        backgroundColor: AppColors.bg,
        appBar: AppBar(backgroundColor: AppColors.bg, title: const Text('发帖')),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('请先登录', style: TextStyle(fontSize: 18, color: AppColors.text)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.go('/login'),
                child: const Text('去登录'),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        backgroundColor: AppColors.bg,
        leading: IconButton(icon: const Icon(Icons.close, color: AppColors.text), onPressed: () => context.pop()),
        title: const Text('发帖', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w500)),
        actions: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: ElevatedButton(
              onPressed: _canPost ? _handlePost : null,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.text,
                foregroundColor: AppColors.bg,
                disabledBackgroundColor: AppColors.text2.withValues(alpha: 0.3),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9999)),
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              ),
              child: _isPosting
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Text('发帖', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w500)),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  YanAvatar(avatar: (user?.name.isNotEmpty == true) ? user!.name.substring(0, 1) : '?', avatarBg: user?.avatarBg ?? 'linear-gradient(135deg,#667eea,#764ba2)', size: 40, fontSize: 16),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        TextField(
                          controller: _controller,
                          focusNode: _focusNode,
                          maxLength: _maxChars,
                          maxLines: null,
                          style: const TextStyle(fontSize: 18, color: AppColors.text, height: 1.5),
                          decoration: const InputDecoration(hintText: '有什么新鲜事？', hintStyle: TextStyle(color: AppColors.text2, fontSize: 18), border: InputBorder.none, counterText: ''),
                        ),
                        if (_location != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Row(
                              children: [
                                const Icon(Icons.location_on, size: 14, color: AppColors.accent),
                                const SizedBox(width: 4),
                                Text(_location!, style: const TextStyle(fontSize: 13, color: AppColors.accent)),
                                const SizedBox(width: 8),
                                GestureDetector(onTap: () => setState(() => _location = null), child: const Icon(Icons.close, size: 14, color: AppColors.text2)),
                              ],
                            ),
                          ),
                        if (_pollOptions.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                ..._pollOptions.map((o) => Padding(
                                  padding: const EdgeInsets.only(bottom: 4),
                                  child: Row(
                                    children: [
                                      const Icon(Icons.poll, size: 14, color: AppColors.accent),
                                      const SizedBox(width: 4),
                                      Text(o, style: const TextStyle(fontSize: 14, color: AppColors.text)),
                                    ],
                                  ),
                                )),
                                GestureDetector(
                                  onTap: () => setState(() => _pollOptions = []),
                                  child: const Text('移除投票', style: TextStyle(fontSize: 12, color: Color(0xFFF4212E))),
                                ),
                              ],
                            ),
                          ),
                        if (_selectedImages.isNotEmpty)
                          SizedBox(
                            height: 100,
                            child: ListView.builder(
                              scrollDirection: Axis.horizontal,
                              itemCount: _selectedImages.length,
                              itemBuilder: (context, index) => Stack(
                                children: [
                                  Container(
                                    margin: const EdgeInsets.only(right: 8, top: 8),
                                    width: 100, height: 100,
                                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), color: AppColors.bg2),
                                    child: ClipRRect(borderRadius: BorderRadius.circular(12), child: Image.file(File(_selectedImages[index]), fit: BoxFit.cover, errorBuilder: (_, __, ___) => const Center(child: Icon(Icons.image, color: AppColors.text2, size: 32)))),
                                  ),
                                  Positioned(
                                    top: 4, right: 12,
                                    child: GestureDetector(
                                      onTap: () => setState(() => _selectedImages.removeAt(index)),
                                      child: Container(width: 20, height: 20, decoration: const BoxDecoration(color: Color(0xFFF4212E), shape: BoxShape.circle), child: const Icon(Icons.close, size: 14, color: Colors.white)),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          Container(height: 0.5, color: AppColors.border),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
            child: Row(
              children: [
                _ToolbarButton(icon: Icons.image_outlined, onTap: _pickImage, color: AppColors.accent),
                _ToolbarButton(icon: Icons.gif_box_outlined, onTap: _showGifPicker, color: AppColors.accent),
                _ToolbarButton(icon: Icons.poll_outlined, onTap: _showPollCreator, color: AppColors.accent),
                _ToolbarButton(icon: Icons.emoji_emotions_outlined, onTap: _showEmojiPicker, color: AppColors.accent),
                _ToolbarButton(icon: Icons.location_on_outlined, onTap: _showLocationPicker, color: AppColors.accent),
                _ToolbarButton(icon: Icons.calendar_today_outlined, onTap: _showDatePicker, color: AppColors.accent),
                const Spacer(),
                if (_charCount > 0) ...[
                  Container(
                    width: 24, height: 24,
                    decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: _counterColor, width: 2)),
                    child: Center(child: Text('${_maxChars - _charCount}', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: _counterColor))),
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _handlePost() async {
    if (!_canPost) return;
    setState(() => _isPosting = true);
    try {
      var content = _controller.text.trim();
      await ref.read(feedProvider.notifier).addTweet(
        content,
        imagePaths: _selectedImages.isNotEmpty ? _selectedImages : null,
        location: _location,
      );
      if (mounted) context.pop();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('发帖失败: $e')));
    } finally {
      if (mounted) setState(() => _isPosting = false);
    }
  }
}

class _ToolbarButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final Color color;
  const _ToolbarButton({required this.icon, required this.onTap, required this.color});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(9999),
      child: Padding(padding: const EdgeInsets.all(8), child: Icon(icon, size: 22, color: color)),
    );
  }
}
