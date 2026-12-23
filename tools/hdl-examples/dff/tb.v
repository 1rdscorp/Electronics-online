// Testbench with a clock generator and checks
`timescale 1ns/1ps
module dff_tb;
  reg  clk = 0, rst = 0, d = 0;
  wire q;

  dff dut (.clk(clk), .rst(rst), .d(d), .q(q));

  // 100 MHz clock: 5 ns low, 5 ns high, rising at 5, 15, 25 ns
  always #5 clk = ~clk;

  // inputs change only on multiples of 10 ns, between rising edges
  initial begin
    rst = 1; d = 1;
    #20;
    if (q !== 1'b0) $display("FAIL: reset did not clear q");
    rst = 0;
    #10;
    if (q !== 1'b1) $display("FAIL: q did not copy d = 1");
    d = 0;
    #10;
    if (q !== 1'b0) $display("FAIL: q did not copy d = 0");
    d = 1;
    #10;
    rst = 1;
    #10;
    if (q !== 1'b0) $display("FAIL: reset did not clear q");
    rst = 0;
    #20;
    $display("DFF test finished");
    $finish;
  end
endmodule
